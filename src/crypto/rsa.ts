// RSA-OAEP with SHA-256 and MGF1, RFC 8017. Algorithm 1: user details and key wrapping.
import { concat, equal, fromBig, toBig } from "./bytes.ts";
import { mod, modinv, modpow, randomPrime } from "./bigint.ts";
import { random } from "./drbg.ts";
import { sha256 } from "./sha256.ts";

const E = 65537n;
const HASH = 32;

export type RsaPublic = { n: bigint; size: number };
export type RsaPrivate = RsaPublic & { p: bigint; q: bigint; dp: bigint; dq: bigint; qInv: bigint };

export function rsaFromPrimes(p: bigint, q: bigint): RsaPrivate {
  const n = p * q, d = modinv(E, (p - 1n) * (q - 1n));
  return { n, size: Math.ceil(n.toString(2).length / 8), p, q, dp: d % (p - 1n), dq: d % (q - 1n), qInv: modinv(q, p) };
}

export function rsaGenerate(bits = 2048): RsaPrivate {
  for (;;) {
    const p = randomPrime(bits / 2), q = randomPrime(bits / 2);
    if (p !== q && (p - 1n) % E && (q - 1n) % E) return rsaFromPrimes(p, q);
  }
}

function mask(data: Uint8Array, seed: Uint8Array) {
  const out = data.slice();
  for (let i = 0; i * HASH < out.length; i++) {
    const h = sha256(concat(seed, fromBig(BigInt(i), 4)));
    for (let j = 0; j < HASH && i * HASH + j < out.length; j++) out[i * HASH + j] ^= h[j];
  }
  return out;
}

const LABEL = sha256(new Uint8Array()); // no label
const room = (k: RsaPublic) => k.size - 2 * HASH - 2; // 190 bytes with a 2048-bit key

function encryptBlock(k: RsaPublic, message: Uint8Array) {
  const data = concat(LABEL, new Uint8Array(room(k) - message.length), Uint8Array.of(1), message);
  const seed = random(HASH);
  const db = mask(data, seed);
  return fromBig(modpow(toBig(concat(Uint8Array.of(0), mask(seed, db), db)), E, k.n), k.size);
}

// ponytail: BigInt arithmetic is not constant-time. It only ever opens records whose MAC passed, so an
// attacker cannot feed it chosen ciphertexts; add blinding if it ever decrypts input straight from a visitor.
function decryptBlock(k: RsaPrivate, block: Uint8Array) {
  const c = toBig(block);
  if (block.length !== k.size || c >= k.n) throw new Error("Decryption failed");
  const m1 = modpow(c, k.dp, k.p), m2 = modpow(c, k.dq, k.q);
  const m = fromBig(m2 + mod(k.qInv * (m1 - m2), k.p) * k.q, k.size);
  const seed = mask(m.subarray(1, 1 + HASH), m.subarray(1 + HASH));
  const data = mask(m.subarray(1 + HASH), seed);
  let at = HASH;
  while (data[at] === 0) at++;
  // One error for every kind of failure (RFC 8017 7.1.2).
  if (m[0] !== 0 || !equal(data.subarray(0, HASH), LABEL) || data[at] !== 1) throw new Error("Decryption failed");
  return data.slice(at + 1);
}

// Text longer than one block is split; each block is encrypted on its own.
export function rsaEncrypt(k: RsaPublic, message: Uint8Array) {
  const blocks = [];
  for (let at = 0; at === 0 || at < message.length; at += room(k)) blocks.push(encryptBlock(k, message.subarray(at, at + room(k))));
  return concat(...blocks);
}
export function rsaDecrypt(k: RsaPrivate, data: Uint8Array) {
  const blocks = [];
  for (let at = 0; at === 0 || at < data.length; at += k.size) blocks.push(decryptBlock(k, data.subarray(at, at + k.size)));
  return concat(...blocks);
}
