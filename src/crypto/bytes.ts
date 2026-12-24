// Small byte helpers. No cryptography here.
const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

export const utf8 = (s: string) => enc.encode(s);
export const text = (b: Uint8Array) => dec.decode(b);

export function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export const unhex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16));
export const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64url");
export const unb64 = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

export const toBig = (b: Uint8Array) => (b.length ? BigInt(`0x${hex(b)}`) : 0n);
export const fromBig = (n: bigint, length: number) => {
  const s = n.toString(16);
  if (s.length > length * 2) throw new RangeError("Number too large");
  return unhex(s.padStart(length * 2, "0"));
};

// Looks at every byte whatever happens, so the time taken does not say where two values differ.
export function equal(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(b: Uint8Array) {
  let out = "", acc = 0, bits = 0;
  for (const x of b) {
    acc = (acc << 8) | x;
    for (bits += 8; bits >= 5; bits -= 5) out += B32[(acc >>> (bits - 5)) & 31];
    acc &= 0xff;
  }
  return bits ? out + B32[(acc << (5 - bits)) & 31] : out;
}
