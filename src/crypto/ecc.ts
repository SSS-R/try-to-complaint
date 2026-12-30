// ECC encryption on the P-256 curve. Algorithm 2: complaints, replies and other written text.
// Both sides reach the same shared point, as in Diffie-Hellman, and the message point is added to it. Formal name: EC-ElGamal.
// No AES hides inside: the text itself becomes curve points, 30 bytes at a time.
import { concat, fromBig, toBig } from "./bytes.ts";
import { randomBelow } from "./drbg.ts";
import { G, N, fixed, lift, minus, multiply, pack, plus, unpack, type Point } from "./p256.ts";

export const ROOM = 30;
export const CHUNK = 66; // two compressed points

let timesG: ReturnType<typeof fixed> | undefined;
export const publicPoint = (d: bigint) => (timesG ??= fixed(G))(d);

// Text to a point (Koblitz encoding): x = [length][30 bytes][counter]. Raise the counter until x is on the curve; each try works half the time.
function encode(bytes: Uint8Array): Point {
  const base = toBig(concat(Uint8Array.of(bytes.length), bytes, new Uint8Array(ROOM - bytes.length))) << 8n;
  for (let j = 0n; j < 256n; j++) {
    const y = lift(base + j);
    if (y !== null) return { x: base + j, y };
  }
  throw new Error("Encoding failed"); // chance about 2^-256
}
function decode({ x }: Point) {
  const b = fromBig(x, 32);
  if (b[0] > ROOM) throw new Error("Decryption failed");
  return b.slice(1, 1 + b[0]);
}

// (kG, M + kQ) with a new random k for every chunk.
export function encryptor(q: Point) {
  const timesQ = fixed(q);
  return (message: Uint8Array) => {
    const out = [];
    for (let at = 0; at === 0 || at < message.length; at += ROOM) {
      const m = encode(message.subarray(at, at + ROOM));
      let k: bigint, s: Point;
      do { k = randomBelow(N); s = timesQ(k); } while (s.x === m.x); // M + kQ must not be infinity or a doubling
      out.push(pack(publicPoint(k)), pack(plus(m, s)));
    }
    return concat(...out);
  };
}

export function decrypt(d: bigint, data: Uint8Array) {
  if (!data.length || data.length % CHUNK) throw new Error("Decryption failed");
  const out = [];
  for (let at = 0; at < data.length; at += CHUNK) {
    const s = multiply(d, unpack(data.subarray(at, at + 33)));
    out.push(decode(minus(unpack(data.subarray(at + 33, at + CHUNK)), s)));
  }
  return concat(...out);
}

// A private key made from secret bytes, so whoever has the bytes has the key.
export const privateFrom = (seed64: Uint8Array) => (toBig(seed64) % (N - 1n)) + 1n;
