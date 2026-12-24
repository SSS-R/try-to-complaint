// Sign-in codes from an authenticator app, RFC 6238 on top of RFC 4226: HMAC-SHA1, 6 digits, a new one every 30 seconds.
import { fromBig, utf8, equal } from "./bytes.ts";
import { hmacSha1 } from "./hmac.ts";

export const stepAt = (ms: number) => Math.floor(ms / 30_000);

export function totp(secret: Uint8Array, step: number, digits = 6) {
  const h = hmacSha1(secret, fromBig(BigInt(step), 8));
  const at = h[19] & 15;
  const n = ((h[at] & 0x7f) << 24) | (h[at + 1] << 16) | (h[at + 2] << 8) | h[at + 3];
  return String(n % 10 ** digits).padStart(digits, "0");
}

// The step a code belongs to, or null. One step either way allows for a slow phone clock.
export function matchTotp(secret: Uint8Array, code: string, now: number) {
  let found: number | null = null;
  for (const step of [stepAt(now) - 1, stepAt(now), stepAt(now) + 1]) if (equal(utf8(totp(secret, step)), utf8(code))) found = step;
  return found;
}
