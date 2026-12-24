// Number theory for RSA and the curve.
import { randomBelow, random } from "./drbg.ts";
import { toBig } from "./bytes.ts";

export const mod = (a: bigint, m: bigint) => { const r = a % m; return r < 0n ? r + m : r; };

// base^exp mod m, four exponent bits at a time.
export function modpow(base: bigint, exp: bigint, m: bigint) {
  const table = [1n, mod(base, m)];
  for (let i = 2; i < 16; i++) table.push((table[i - 1] * table[1]) % m);
  let out = 1n;
  for (const digit of exp.toString(16)) {
    for (let i = 0; i < 4; i++) out = (out * out) % m;
    const d = parseInt(digit, 16);
    if (d) out = (out * table[d]) % m;
  }
  return out % m;
}

// Extended Euclid.
export function modinv(a: bigint, m: bigint) {
  let [r0, r1, s0, s1] = [m, mod(a, m), 0n, 1n];
  while (r1) { const q = r0 / r1; [r0, r1, s0, s1] = [r1, r0 - q * r1, s1, s0 - q * s1]; }
  if (r0 !== 1n) throw new Error("No inverse");
  return mod(s0, m);
}

const SMALL: bigint[] = [];
for (let n = 3n; n < 2000n; n += 2n) if (SMALL.every((p) => n % p)) SMALL.push(n);

// Miller-Rabin. 40 rounds: a composite passes with probability below 2^-80.
export function isPrime(n: bigint, rounds = 40) {
  if (n < 2n) return false;
  if (n % 2n === 0n) return n === 2n;
  for (const p of SMALL) if (n % p === 0n) return n === p;
  let d = n - 1n, s = 0;
  while (d % 2n === 0n) { d /= 2n; s++; }
  witness: for (let i = 0; i < rounds; i++) {
    let x = modpow(randomBelow(n - 1n), d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let j = 1; j < s; j++) { x = (x * x) % n; if (x === n - 1n) continue witness; }
    return false;
  }
  return true;
}

// A prime with its two top bits set, so two of them multiply to exactly twice the bits.
export function randomPrime(bits: number) {
  const top = 3n << BigInt(bits - 2);
  for (;;) {
    const n = toBig(random(bits / 8)) | top | 1n;
    if (isPrime(n)) return n;
  }
}
