import * as node from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { fromBig, text, toBig, utf8 } from "./bytes";
import { isPrime, modinv, modpow } from "./bigint";
import { random } from "./drbg";
import { CHUNK, decrypt, encryptor, privateFrom, publicPoint } from "./elgamal";
import { G, N, fixed, multiply, pack, unpack } from "./p256";
import { rsaDecrypt, rsaEncrypt, rsaGenerate, type RsaPrivate } from "./rsa";

const LONG = "লিফটের লাইন অনেক লম্বা। The lift queue is long. ".repeat(12);

test("number theory", () => {
  expect(modpow(4n, 13n, 497n)).toBe(445n);
  expect((modinv(17n, 3120n) * 17n) % 3120n).toBe(1n);
  expect([2n, 3n, 1999n, 2003n, 2n ** 127n - 1n].every((n) => isPrime(n))).toBe(true);
  // 561 and 3215031751 fool weaker tests
  expect([0n, 1n, 4n, 561n, 3215031751n, 2n ** 127n - 3n, 2003n * 2011n].some((n) => isPrime(n))).toBe(false);
});

test("P-256 published multiples of G, and random ones against Node", () => {
  expect(multiply(2n, G).x).toBe(0x7cf27b188d034f7e8a52380304b51ac3c08969e277f21b35a60b48fc47669978n);
  expect(multiply(3n, G).x).toBe(0x5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6cn);
  expect(multiply(N - 1n, G).x).toBe(G.x);
  expect(() => multiply(N, G)).toThrow();
  const timesG = fixed(G);
  for (let i = 0; i < 20; i++) {
    const d = privateFrom(random(64));
    const ecdh = node.createECDH("prime256v1");
    ecdh.setPrivateKey(fromBig(d, 32));
    const want = ecdh.getPublicKey("hex", "compressed");
    expect(Buffer.from(pack(multiply(d, G))).toString("hex")).toBe(want);
    expect(Buffer.from(pack(timesG(d))).toString("hex")).toBe(want);
    expect(unpack(pack(timesG(d)))).toEqual(timesG(d));
  }
  expect(() => unpack(new Uint8Array(33))).toThrow();
  expect(() => unpack(Uint8Array.of(2, ...fromBig(2n ** 256n - 1n, 32)))).toThrow();
});

test("EC-ElGamal: every length, Bangla, fresh randomness, wrong key", () => {
  const d = privateFrom(random(64)), seal = encryptor(publicPoint(d));
  for (const n of [0, 1, 29, 30, 31, 60, 61]) {
    const m = random(n), c = seal(m);
    expect(c.length).toBe(Math.max(1, Math.ceil(n / 30)) * CHUNK);
    expect(decrypt(d, c)).toEqual(m);
  }
  expect(text(decrypt(d, seal(utf8(LONG))))).toBe(LONG);
  expect(seal(utf8("same"))).not.toEqual(seal(utf8("same")));
  let readable = false;
  try { readable = text(decrypt(privateFrom(random(64)), seal(utf8("secret")))) === "secret"; } catch {}
  expect(readable).toBe(false);
  expect(() => decrypt(d, new Uint8Array())).toThrow();
  expect(() => decrypt(d, new Uint8Array(65))).toThrow();
});

let key: RsaPrivate;
let pub: node.KeyObject, priv: node.KeyObject;
beforeAll(() => {
  key = rsaGenerate();
  const b = (n: bigint) => Buffer.from(fromBig(n, Math.ceil(n.toString(16).length / 2))).toString("base64url");
  const d = modinv(65537n, (key.p - 1n) * (key.q - 1n));
  const jwk = { kty: "RSA", n: b(key.n), e: "AQAB", d: b(d), p: b(key.p), q: b(key.q), dp: b(key.dp), dq: b(key.dq), qi: b(key.qInv) };
  pub = node.createPublicKey({ key: jwk, format: "jwk" });
  priv = node.createPrivateKey({ key: jwk, format: "jwk" });
}, 60_000);
const oaep = { padding: node.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" };

test("RSA-OAEP both ways against Node, long text, damage", () => {
  expect(key.n.toString(2).length).toBe(2048);
  for (const n of [0, 1, 100, 190]) {
    const m = random(n);
    expect(new Uint8Array(node.privateDecrypt({ key: priv, ...oaep }, rsaEncrypt(key, m)))).toEqual(m);
    expect(rsaDecrypt(key, new Uint8Array(node.publicEncrypt({ key: pub, ...oaep }, m)))).toEqual(m);
  }
  expect(text(rsaDecrypt(key, rsaEncrypt(key, utf8(LONG))))).toBe(LONG);
  const c = rsaEncrypt(key, utf8("student"));
  expect(c).not.toEqual(rsaEncrypt(key, utf8("student")));
  c[100] ^= 1;
  expect(() => rsaDecrypt(key, c)).toThrow("Decryption failed");
  expect(() => rsaDecrypt(key, new Uint8Array(256).fill(255))).toThrow("Decryption failed");
  expect(toBig(c) > 0n).toBe(true);
});
