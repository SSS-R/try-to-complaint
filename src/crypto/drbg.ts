// HMAC-DRBG with SHA-256, NIST SP 800-90A. Every random value in the app comes from here.
import { concat, toBig } from "./bytes.ts";
import { entropy } from "./entropy.ts";
import { hmac } from "./hmac.ts";

export class Drbg {
  private k = new Uint8Array(32);
  private v = new Uint8Array(32).fill(1);
  constructor(seed: Uint8Array) { this.update(seed); }

  private update(data?: Uint8Array) {
    for (const mark of data?.length ? [0, 1] : [0]) {
      this.k = hmac(this.k, concat(this.v, Uint8Array.of(mark), data ?? new Uint8Array()));
      this.v = hmac(this.k, this.v);
    }
  }
  reseed(seed: Uint8Array) { this.update(seed); }
  bytes(n: number) {
    const out = new Uint8Array(n);
    for (let at = 0; at < n; at += 32) {
      this.v = hmac(this.k, this.v);
      out.set(this.v.subarray(0, n - at), at);
    }
    this.update();
    return out;
  }
}

const RESEED_AFTER = 1000;
let rng: Drbg | undefined, used = 0;

export function random(n: number) {
  if (!rng) rng = new Drbg(entropy(48));
  else if (++used % RESEED_AFTER === 0) rng.reseed(entropy(48));
  return rng.bytes(n);
}

// Even spread over 1 .. max-1: out-of-range draws are thrown away, not wrapped round.
export function randomBelow(max: bigint) {
  const bits = max.toString(2).length, length = Math.ceil(bits / 8);
  for (;;) {
    const n = toBig(random(length)) >> BigInt(length * 8 - bits);
    if (n > 0n && n < max) return n;
  }
}
