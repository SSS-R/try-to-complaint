// SHA-256, FIPS 180-4.

// The constants are the first 32 fraction bits of the cube and square roots of the first primes.
const primes: bigint[] = [];
for (let n = 2n; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
function root(n: bigint, k: bigint) {
  let lo = 0n, hi = 1n << 80n;
  while (hi - lo > 1n) { const mid = (lo + hi) / 2n; if (mid ** k <= n) lo = mid; else hi = mid; }
  return lo;
}
const K = Int32Array.from(primes, (p) => Number(BigInt.asIntN(32, root(p << 96n, 3n))));
const START = Int32Array.from(primes.slice(0, 8), (p) => Number(BigInt.asIntN(32, root(p << 64n, 2n))));

export const initial = () => START.slice();

const W = new Int32Array(64);

// Mixes one 16-word block into the state h.
export function compress(h: Int32Array, block: Int32Array) {
  for (let i = 0; i < 16; i++) W[i] = block[i];
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15], y = W[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
  for (let i = 0; i < 64; i++) {
    const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (k + s1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
}

// Adds the padding and mixes everything in. `before` = bytes already mixed into h (HMAC starts from a saved state).
export function absorb(h: Int32Array, data: Uint8Array, before = 0) {
  const padded = new Uint8Array(Math.ceil((data.length + 9) / 64) * 64);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setBigUint64(padded.length - 8, BigInt(before + data.length) * 8n);
  const block = new Int32Array(16);
  for (let at = 0; at < padded.length; at += 64) {
    for (let i = 0; i < 16; i++) block[i] = view.getInt32(at + i * 4);
    compress(h, block);
  }
  return h;
}

export function toBytes(words: Int32Array) {
  const out = new Uint8Array(words.length * 4);
  const view = new DataView(out.buffer);
  words.forEach((w, i) => view.setInt32(i * 4, w));
  return out;
}

export const sha256 = (data: Uint8Array) => toBytes(absorb(initial(), data));
