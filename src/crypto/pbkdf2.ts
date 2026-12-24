// PBKDF2-HMAC-SHA256, RFC 8018, one 32-byte block.
import { concat } from "./bytes.ts";
import { hmacKey, hmacWith } from "./hmac.ts";
import { compress, toBytes } from "./sha256.ts";

const BREATHE = 20_000;

export async function pbkdf2(password: Uint8Array, salt: Uint8Array, iterations: number) {
  const { inner, outer } = hmacKey(password);
  const first = hmacWith({ inner, outer }, concat(salt, Uint8Array.of(0, 0, 0, 1)));
  const view = new DataView(first.buffer);
  // Every later round hashes exactly 32 bytes after the 64-byte key block, so the padding never changes.
  const block = new Int32Array(16);
  block[8] = 0x80000000 | 0;
  block[15] = (64 + 32) * 8;
  const u = Int32Array.from({ length: 8 }, (_, i) => view.getInt32(i * 4));
  const out = u.slice();
  const h = new Int32Array(8);
  for (let n = 1; n < iterations; n++) {
    block.set(u); h.set(inner); compress(h, block);
    block.set(h); u.set(outer); compress(u, block);
    for (let i = 0; i < 8; i++) out[i] ^= u[i];
    // Let other visitors' requests run in between: this takes most of a second.
    if (n % BREATHE === 0) await new Promise((r) => setImmediate(r));
  }
  return toBytes(out);
}
