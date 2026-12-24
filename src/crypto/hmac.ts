// HMAC, RFC 2104.
import { concat } from "./bytes.ts";
import { sha1 } from "./sha1.ts";
import { absorb, initial, compress, sha256, toBytes } from "./sha256.ts";

const pad = (key: Uint8Array, x: number) => {
  const block = new Uint8Array(64).fill(x);
  key.forEach((k, i) => { block[i] ^= k; });
  return block;
};

// The key is the same for every call, so its two blocks are mixed in once and the state is reused.
export type HmacKey = { inner: Int32Array; outer: Int32Array };
export function hmacKey(key: Uint8Array): HmacKey {
  const k = key.length > 64 ? sha256(key) : key;
  const start = (x: number) => {
    const block = pad(k, x), view = new DataView(block.buffer), h = initial();
    compress(h, Int32Array.from({ length: 16 }, (_, i) => view.getInt32(i * 4)));
    return h;
  };
  return { inner: start(0x36), outer: start(0x5c) };
}

export const hmacWith = (k: HmacKey, data: Uint8Array) => toBytes(absorb(k.outer.slice(), toBytes(absorb(k.inner.slice(), data, 64)), 64));
export const hmac = (key: Uint8Array, data: Uint8Array) => hmacWith(hmacKey(key), data);

export function hmacSha1(key: Uint8Array, data: Uint8Array) {
  const k = key.length > 64 ? sha1(key) : key;
  return sha1(concat(pad(k, 0x5c), sha1(concat(pad(k, 0x36), data))));
}
