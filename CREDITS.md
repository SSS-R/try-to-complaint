# CREDITS

Every borrowed idea, design or piece of code goes here, in the same change that uses it.
All crypto code in this project is written by the group. Sources below are **standards and
references only** unless the status says otherwise.

| Source | Licence | What was taken | Where it lives | Status |
|---|---|---|---|---|
| FIPS 180-4 (SHA-1, SHA-256) | public standard | algorithm spec + test vectors | `src/crypto/sha*.ts` | in use 2026-12-24 |
| RFC 2104 / RFC 4231 (HMAC) | IETF | spec + test vectors | `src/crypto/hmac.ts` | in use 2026-12-24 |
| RFC 8018 (PBKDF2) | IETF | spec | `src/crypto/pbkdf2.ts` | in use 2026-12-24 |
| NIST SP 800-90A (HMAC-DRBG) | public standard | spec | `src/crypto/drbg.ts` | in use 2026-12-24 |
| RFC 8017 (RSA-OAEP, MGF1) | IETF | spec | `src/crypto/rsa.ts` | in use 2026-12-24 |
| SEC 2 / FIPS 186 (P-256 params) | public standard | curve constants | `src/crypto/p256.ts` | in use 2026-12-24 |
| Koblitz, "Elliptic Curve Cryptosystems" (1987); ECPack.wl paper (arXiv 2611.20548) | academic | message-to-point encoding idea | `src/crypto/elgamal.ts` | in use 2026-12-24 |
| RFC 4226 / RFC 6238 (HOTP/TOTP) | IETF | spec + test vectors | `src/crypto/totp.ts` | in use 2026-12-24 |
| Impeccable world catalog: "rw-centre-rail-reference-setting" and "digital-design-canon-monochrome-product-marketing" (impeccable.style, via the `impeccable` skill) | skill reference material | visual grammar for directions B and C (no code or assets copied) | `src/app/b`, `src/app/c` | design round 2026-12-13 |
| Reddit's feed UI pattern (boards, vote rail, flair, threaded replies) | pattern only | interaction grammar for direction D. No branding, names, colours or assets | `src/app/d` | design round 2026-12-13 |
| [`@noble/curves`](https://github.com/paulmillr/noble-curves) | MIT (to confirm from LICENSE) | dev-only cross-check oracle in tests, never shipped | nowhere | not used: tests compare with published values and Node's own crypto |
| [FixMyStreet](https://github.com/mysociety/fixmystreet) | AGPL-3.0 | ideas only, no code: report button, hide instead of delete, similar reports shown before posting | `docs/FEATURES.md` S10, S11, M4 | in use 2026-12-24 |
| [node-postgres](https://github.com/brianc/node-postgres) (`pg`) | MIT | dependency, unmodified: Postgres driver | `src/db/index.ts` | in use 2026-12-24 |
| [Drizzle ORM](https://github.com/drizzle-team/drizzle-orm) and Drizzle Kit | Apache-2.0, MIT | dependency, unmodified: queries and table scripts | `src/db`, `drizzle/` | in use 2026-12-24 |
| [Vitest](https://github.com/vitest-dev/vitest) and [PGlite](https://github.com/electric-sql/pglite) | MIT, Apache-2.0 | dev only, unmodified: test runner and in-memory Postgres | `src/domain/complaints.test.ts` | in use 2026-12-24 |
| [node-qrcode](https://github.com/soldair/node-qrcode) (`qrcode`) | MIT | dependency, unmodified: draws the QR code on the setup page. No crypto. | `src/app/d/setup/page.tsx` | in use 2026-12-24 |
| [Discourse](https://github.com/discourse/discourse) | GPL-2.0 | ideas only, no code: a review queue for reports, and a reason when staff hide a post | `src/app/d/admin` | in use 2026-12-24 |
