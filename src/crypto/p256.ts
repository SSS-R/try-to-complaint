// The NIST P-256 curve, y^2 = x^3 - 3x + b, FIPS 186-4. Points are kept in Jacobian form (X/Z^2, Y/Z^3).
import { fromBig, toBig } from "./bytes.ts";
import { modinv, modpow } from "./bigint.ts";

export const P = 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n;
export const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;

export type Point = { x: bigint; y: bigint }; // never the point at infinity
export const G: Point = {
  x: 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n,
  y: 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n,
};

type Jac = { x: bigint; y: bigint; z: bigint }; // z = 0 is infinity
const ZERO: Jac = { x: 1n, y: 1n, z: 0n };

function double({ x, y, z }: Jac): Jac {
  if (z === 0n || y === 0n) return ZERO;
  const zz = (z * z) % P, yy = (y * y) % P, s = (4n * x * yy) % P;
  const m = (3n * (x - zz) * (x + zz)) % P;
  const x3 = (m * m - 2n * s) % P;
  return { x: x3, y: (m * (s - x3) - 8n * yy * yy) % P, z: (2n * y * z) % P };
}

function add(a: Jac, b: Jac): Jac {
  if (a.z === 0n) return b;
  if (b.z === 0n) return a;
  const z1 = (a.z * a.z) % P, z2 = (b.z * b.z) % P;
  const u1 = (a.x * z2) % P, u2 = (b.x * z1) % P;
  const s1 = (a.y * z2 * b.z) % P, s2 = (b.y * z1 * a.z) % P;
  const h = (u2 - u1) % P, r = (s2 - s1) % P;
  if (h === 0n || h === P || h === -P) return r === 0n || r === P || r === -P ? double(a) : ZERO;
  const hh = (h * h) % P, hhh = (h * hh) % P, v = (u1 * hh) % P;
  const x = (r * r - hhh - 2n * v) % P;
  return { x, y: (r * (v - x) - s1 * hhh) % P, z: (h * a.z * b.z) % P };
}

const jac = (p: Point): Jac => ({ ...p, z: 1n });
function affine({ x, y, z }: Jac): Point {
  if (z % P === 0n) throw new Error("Point at infinity");
  const i = modinv(z, P), ii = (i * i) % P;
  const norm = (n: bigint) => ((n % P) + P) % P;
  return { x: norm(x * ii), y: norm(y * ii * i) };
}

const digits = (k: bigint) => Array.from(k.toString(16).padStart(64, "0"), (d) => parseInt(d, 16));

// k * point, four bits at a time.
// ponytail: not constant-time, and BigInt cannot be. Fine on a server nobody else runs code on.
export function multiply(k: bigint, point: Point) {
  const table = [ZERO, jac(point)];
  for (let i = 2; i < 16; i++) table.push(add(table[i - 1], table[1]));
  let out = ZERO;
  for (const d of digits(k)) out = add(double(double(double(double(out)))), table[d]);
  return affine(out);
}

// For a point that is multiplied again and again: every 4-bit step is worked out once, and then only additions are left.
export function fixed(point: Point) {
  const rows: Jac[][] = [];
  let base = jac(point);
  for (let i = 0; i < 64; i++) {
    const row = [ZERO, base];
    for (let j = 2; j < 16; j++) row.push(add(row[j - 1], base));
    rows.push(row);
    base = add(row[15], base);
  }
  return (k: bigint) => affine(digits(k).reduce((sum, d, i) => add(sum, rows[63 - i][d]), ZERO));
}

export const plus = (a: Point, b: Point) => affine(add(jac(a), jac(b)));
export const minus = (a: Point, b: Point) => plus(a, { x: b.x, y: P - b.y });

// The y for an x, or null when no point has that x (about half of them).
export function lift(x: bigint) {
  const yy = (((x * x - 3n) * x + B) % P + P) % P;
  const y = modpow(yy, (P + 1n) / 4n, P);
  return (y * y) % P === yy ? y : null;
}

// Compressed form: 02 or 03 for an even or odd y, then x. 33 bytes.
export function pack({ x, y }: Point) {
  const out = new Uint8Array(33);
  out[0] = y & 1n ? 3 : 2;
  out.set(fromBig(x, 32), 1);
  return out;
}
export function unpack(b: Uint8Array): Point {
  const x = toBig(b.subarray(1)), y = b.length === 33 && (b[0] === 2 || b[0] === 3) && x < P ? lift(x) : null;
  if (y === null) throw new Error("Not a point on the curve");
  return { x, y: (y & 1n) === BigInt(b[0] - 2) ? y : P - y };
}
