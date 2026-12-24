import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The lab rule: every algorithm is our own. Tests may compare against Node's crypto; entropy.ts reads the system's random seed.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.ts", "src/crypto/entropy.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: ["crypto", "node:crypto", "bcrypt", "bcryptjs", "argon2", "jose", "jsonwebtoken", "next-auth", "lucia", "iron-session", "crypto-js", "node-forge", "elliptic"],
        patterns: ["@noble/*", "@auth/*"],
      }],
      "no-restricted-globals": ["error", { name: "crypto", message: "Use src/crypto." }],
      "no-restricted-properties": ["error", ...["globalThis", "window", "self"].map((object) => ({ object, property: "crypto", message: "Use src/crypto." }))],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
