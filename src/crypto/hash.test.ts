// Published test values (FIPS 180-4, RFC 4231, RFC 7914, RFC 6238), then random inputs compared with Node's own crypto.
// Node's crypto is allowed in tests only, as an independent second opinion.
import * as node from "node:crypto";
import { expect, test } from "vitest";
import { base32, hex, unhex, utf8 } from "./bytes";
import { Drbg, random, randomBelow } from "./drbg";
import { hmac, hmacSha1 } from "./hmac";
import { pbkdf2 } from "./pbkdf2";
import { sha1 } from "./sha1";
import { sha256 } from "./sha256";
import { matchTotp, totp } from "./totp";

test("SHA-256 and SHA-1 published values", () => {
  expect(hex(sha256(utf8("abc")))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  expect(hex(sha256(utf8("")))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  expect(hex(sha256(utf8("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")))).toBe("248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  expect(hex(sha1(utf8("abc")))).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
});

test("HMAC published values", () => {
  expect(hex(hmac(new Uint8Array(20).fill(0x0b), utf8("Hi There")))).toBe("b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7");
  expect(hex(hmac(utf8("Jefe"), utf8("what do ya want for nothing?")))).toBe("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
});

test("every length around the block edges matches Node", () => {
  for (let n = 0; n < 200; n++) {
    const data = random(n), key = random(n);
    expect(hex(sha256(data))).toBe(node.createHash("sha256").update(data).digest("hex"));
    expect(hex(sha1(data))).toBe(node.createHash("sha1").update(data).digest("hex"));
    expect(hex(hmac(key, data))).toBe(node.createHmac("sha256", key).update(data).digest("hex"));
    expect(hex(hmacSha1(key, data))).toBe(node.createHmac("sha1", key).update(data).digest("hex"));
  }
});

test("PBKDF2", async () => {
  // RFC 7914 section 11, first 32 of 64 bytes
  expect(hex(await pbkdf2(utf8("passwd"), utf8("salt"), 1))).toBe("55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc");
  expect(hex(await pbkdf2(utf8("Password"), utf8("NaCl"), 80000))).toBe("4ddcd8f60b98be21830cee5ef22701f9641a4418d04c0414aeff08876b34ab56");
  expect(hex(await pbkdf2(utf8("পাসওয়ার্ড"), random(0), 21000))).toBe(node.pbkdf2Sync("পাসওয়ার্ড", "", 21000, 32, "sha256").toString("hex"));
});

test("TOTP published values, and one step of slack", () => {
  const secret = utf8("12345678901234567890");
  for (const [at, code] of [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]] as const) {
    expect(totp(secret, Math.floor(at / 30), 8)).toBe(code);
  }
  const now = 1_700_000_000_000, step = Math.floor(now / 30_000);
  expect([-2, -1, 0, 1, 2].map((d) => matchTotp(secret, totp(secret, step + d), now))).toEqual([null, step - 1, step, step + 1, null]);
  expect(matchTotp(secret, "", now)).toBeNull();
});

test("base32 (RFC 4648)", () => {
  expect(["f", "fo", "foo", "foob", "fooba", "foobar"].map((s) => base32(utf8(s)))).toEqual(["MY", "MZXQ", "MZXW6", "MZXW6YQ", "MZXW6YTB", "MZXW6YTBOI"]);
});

test("the generator follows SP 800-90A and repeats only with the same seed", () => {
  // The same steps written out with Node's HMAC.
  const seed = unhex("ca851911349384bffe89de1cbdc46e6831e44d34a4fb935ee285dd14b71a7488659ba96c601dc69fc902940805ec0ca8");
  const h = (k: Uint8Array, ...d: Uint8Array[]) => new Uint8Array(node.createHmac("sha256", k).update(Buffer.concat(d)).digest());
  let k: Uint8Array = new Uint8Array(32), v: Uint8Array = new Uint8Array(32).fill(1);
  k = h(k, v, Uint8Array.of(0), seed); v = h(k, v); k = h(k, v, Uint8Array.of(1), seed); v = h(k, v);
  const want = [];
  for (let i = 0; i < 3; i++) { v = h(k, v); want.push(...v); }
  expect(hex(new Drbg(seed).bytes(80))).toBe(hex(Uint8Array.from(want.slice(0, 80))));
  expect(hex(random(32))).not.toBe(hex(random(32)));
  const seen = new Set(Array.from({ length: 300 }, () => randomBelow(6n)));
  expect([...seen].sort()).toEqual([1n, 2n, 3n, 4n, 5n]);
});
