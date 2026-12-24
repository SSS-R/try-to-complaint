// The one call to the operating system: unpredictable seed bytes for our own generator (drbg.ts).
// No program can make real randomness by itself. Nothing else may use the platform's crypto (see eslint.config.mjs).
export const entropy = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
