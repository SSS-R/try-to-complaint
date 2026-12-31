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
| Koblitz, "Elliptic Curve Cryptosystems" (1987); ECPack.wl paper (arXiv 2611.20548) | academic | message-to-point encoding idea | `src/crypto/ecc.ts` | in use 2026-12-24 |
| RFC 4226 / RFC 6238 (HOTP/TOTP) | IETF | spec + test vectors | `src/crypto/totp.ts` | in use 2026-12-24 |
| Impeccable world catalog: "rw-centre-rail-reference-setting" and "digital-design-canon-monochrome-product-marketing" (impeccable.style, via the `impeccable` skill) | skill reference material | visual grammar for directions B and C (no code or assets copied) | `src/app/b`, `src/app/c` | design round 2026-12-13 |
| Reddit's feed UI pattern (boards, vote rail, flair, threaded replies) | pattern only | interaction grammar for direction D. No branding, names, colours or assets | `src/app/(site)` | design round 2026-12-13 |
| [`@noble/curves`](https://github.com/paulmillr/noble-curves) | MIT (to confirm from LICENSE) | dev-only cross-check oracle in tests, never shipped | nowhere | not used: tests compare with published values and Node's own crypto |
| [FixMyStreet](https://github.com/mysociety/fixmystreet) | AGPL-3.0 | ideas only, no code: report button, hide instead of delete, similar reports shown before posting | `src/domain/complaints.ts`, `src/domain/admin.ts` | in use 2026-12-24 |
| [node-postgres](https://github.com/brianc/node-postgres) (`pg`) | MIT | dependency, unmodified: Postgres driver | `src/db/index.ts` | in use 2026-12-24 |
| [Drizzle ORM](https://github.com/drizzle-team/drizzle-orm) and Drizzle Kit | Apache-2.0, MIT | dependency, unmodified: queries and table scripts | `src/db`, `drizzle/` | in use 2026-12-24 |
| [Vitest](https://github.com/vitest-dev/vitest) and [PGlite](https://github.com/electric-sql/pglite) | MIT, Apache-2.0 | dev only, unmodified: test runner and in-memory Postgres | `src/domain/complaints.test.ts` | in use 2026-12-24 |
| [node-qrcode](https://github.com/soldair/node-qrcode) (`qrcode`) | MIT | dependency, unmodified: draws the QR code on the setup page. No crypto. | `src/app/(site)/setup/page.tsx` | in use 2026-12-24 |
| [Discourse](https://github.com/discourse/discourse) | GPL-2.0 | ideas only, no code: a review queue for reports, and a reason when staff hide a post | `src/app/(site)/admin` | in use 2026-12-24 |
| [FixMyStreet house rules and privacy page](https://www.fixmystreet.com/about/house-rules) | content, not reused | ideas only, no text: short plain rules, "don't identify people", a privacy page that says who sees what | `src/app/(site)/rules`, `src/app/(site)/privacy` | in use 2026-12-26 |
| [Next.js view transitions guide](https://nextjs.org/docs/app/guides/view-transitions) | MIT (docs in the `next` package) | pattern: shared name for a post in the feed and on its page, `pointer-events: none` on the overlay. Our own timings and keyframes | `src/app/(site)/_components/post-card.tsx`, `d.css` | in use 2026-12-26 |
| Emil Kowalski's animation guidance ([animations.dev](https://animations.dev/), via the `emil-design-eng` skill) | skill reference material | two easing curves and the timing rules (under 300 ms, exits faster than entrances) | `src/app/(site)/d.css` | in use 2026-12-26 |
| [transitions.dev](https://github.com/Jakubantalik/transitions.dev) by Jakub Antalik, free transitions | Transitions.dev License (checked 2026-12-26: free to use, change and ship inside a product; not to be republished as a transitions library) | adapted timings and keyframe ideas for: number pop-in, text swap, icon swap, success check, error shake, input clear, skeleton reveal, text reveal, shimmer text, menu morph, toast, learn-more hover, checkbox tick. Rewritten for this site's markup and greys | `src/app/(site)/_components/{motion,toast,search-box,ui,controls}.tsx`, rules marked (t) in `src/app/(site)/d.css` | in use 2026-12-26 |
| Gooey plus menu and organic shimmer (named on transitions.dev and libraries.dev) | paid or unlicensed for us, so no code was read or copied | the idea only. The blur-and-contrast filter for joining drops is a long-known SVG technique; markup, motion and use as a board picker are ours | `src/app/(site)/_components/create-tab.tsx`, `.d-drops` and `.d-skel` in `d.css` | in use 2026-12-26 |
| [Better Auth](https://github.com/better-auth/better-auth), Email OTP plugin docs | MIT (LICENSE.md checked 2026-12-31) | ideas only, no code: 6 digits, a limit on tries, a change of address confirmed by a code to the new one | `src/auth/email.ts` | in use 2026-12-31 |
| [Lucia guidebook, email verification codes](https://v2.lucia-auth.com/guidebook/email-verification-codes) | MIT (LICENSE checked 2026-12-31) | ideas only, no code: a new session once the address is confirmed | `src/app/(site)/account-actions.ts` | in use 2026-12-31 |
| [OWASP Email Validation and Verification Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html) | reference only | short-lived codes, limits on sending, never logging a code, an unconfirmed address gives no claim on it | `src/auth/email.ts`, `src/auth/accounts.ts` | in use 2026-12-31 |
| [Resend](https://resend.com) | service, called over HTTPS without its package | delivers the emailed codes | `src/auth/email.ts` | in use 2026-12-31 |
| [React Aria notifications popover example](https://react-spectrum.adobe.com/react-aria/examples/notifications-popover.html) | Apache-2.0 (LICENSE checked) | idea only, no code: a bell that opens a labelled pop-up, not a menu | `src/app/(site)/_components/bell.tsx` | in use 2027-01-01 |
| Facebook's notifications pop-up (Rafi's screenshot) | pattern only | New and Earlier groups, a link to the full list. No branding, colours or assets | `src/app/(site)/_components/bell.tsx` | in use 2027-01-01 |
| [WCAG 2.2, 2.2.1 Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) | W3C guidance | rule followed: 20 seconds of warning, one simple action to stay | `src/app/(site)/_components/idle-watch.tsx` | in use 2027-01-01 |
| [Discourse](https://github.com/discourse/discourse), silenced accounts | GPL-2.0 (LICENSE.txt checked 2027-01-01) | idea only, no code: too many hidden posts stop someone from posting, without locking them out | `src/domain/pause.ts` | in use 2027-01-01 |
| [zk-promises](https://www.usenix.org/conference/usenixsecurity25/presentation/shih) (Shih, Rosenberg, Kailad, Miers, USENIX Security 2025) | research paper | idea only: the anonymous writer's own secret answers "am I banned?", so moderators never learn who it is. We use our author tags, not their zero-knowledge proofs | `src/domain/pause.ts` | in use 2027-01-01 |
| [OWASP Multifactor Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html) | reference only | ask for the second factor again when the password is changed | `changePassword` in `src/auth/accounts.ts` | in use 2027-01-01 |
