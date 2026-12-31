# Try To Complaint: how it works

Built and tested 2026-12-24. This describes the code as it is. ❓ marks what still needs an answer.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript, Node 24 | Our own PBKDF2 at 600,000 rounds takes about 0.4 s. In Python it would take minutes (see `FINDINGS.md`). |
| App | Next.js 16 (App Router, server actions) | one codebase for pages and server |
| Database | PostgreSQL 18 on `noah`, Drizzle ORM | real SQL for the "dump the database" demo; Drizzle has no crypto of its own |
| Look | design D: monochrome, Tailwind 4 and `src/app/(site)/d.css` | |
| Tests | Vitest, PGlite | PGlite is Postgres in memory, so tests never touch the real database |

**No ready-made crypto.** ESLint fails on `node:crypto`, `crypto.subtle` and every common crypto or auth library
(`eslint.config.mjs`). Two exceptions: tests may compare our results with Node's, and `src/crypto/entropy.ts` asks the system for a random seed.

## 2. Algorithms (`src/crypto/`)

| File | Standard | Used for |
|---|---|---|
| `sha256.ts`, `sha1.ts` | FIPS 180-4 | everything below. SHA-1 only for authenticator codes, which require it. |
| `hmac.ts` | RFC 2104 | MACs, lookups, author proofs, TOTP |
| `pbkdf2.ts` | RFC 8018 | passwords: HMAC-SHA256, 16-byte random salt, 600,000 rounds |
| `drbg.ts` | NIST SP 800-90A | every random value |
| `rsa.ts`, `bigint.ts` | RFC 8017 | **algorithm 1:** RSA-2048 with OAEP |
| `p256.ts`, `ecc.ts` | ECC on P-256 (formal name: EC-ElGamal), Koblitz encoding | **algorithm 2:** text, 30 bytes per curve point |
| `totp.ts` | RFC 6238 | second step, and emailed codes |

- **Only asymmetric encryption.** No AES, no hybrid scheme, no ECIES (which hides AES inside). Long text becomes many ECC
  chunks: slow and bulky on purpose.
- ❓ **Ask the teacher:** our generator makes every random value, but its first seed comes from the operating system. No program
  can create that by itself.
- `BigInt` arithmetic is not constant-time, so a precise timing attack is outside what we protect against. Worth saying in the viva.

## 3. Keys (`src/kms/keys.ts`)

| Purpose | Algorithm | Protects |
|---|---|---|
| `details` | RSA-2048 | username, email, phone, department, authenticator secret |
| `content` | P-256 | complaints, replies, status notes, reports |
| `seal` | HMAC | the MAC on every protected row |
| `lookup` | HMAC | finding an account by username or email; recovery codes; emailed codes |

- **Generate:** on first use, from our own generator.
- **Store:** in the `keys` table, private parts encrypted under a master RSA key that exists only in `MASTER_KEY`. Each key row has
  its own MAC, so nobody can slip in a key of their own.
- **Distribute:** `GET /api/keys` publishes the public keys and fingerprints.
- **Rotate:** Admin, Keys. A new version takes all writes, every row is moved over, and the old version is retired once nothing uses
  it. A row that failed its check is never moved, because re-signing it would hide the tampering. `lookup` can't rotate: recovery
  codes can't be recomputed.

## 4. Stored rows (`src/db/sealed.ts`)

- An encrypted value looks like `v2.<ciphertext>`. The number says which key opens it.
- `mac` = HMAC over the table name and **every** column, including status, role and dates. It is checked before anything is
  decrypted. A row that fails is shown as damaged, and a damaged account can't sign in.
- Readable on purpose: board, status, dates, role. They are needed for filtering, and the MAC still covers them.
- A column added later (`source` on replies) is left out of the MAC while it is empty, so rows signed before it existed still check.
- **What a MAC can't show:** a row that was deleted completely, or an old copy of a row put back.

## 5. Anonymity (`src/auth/author.ts`)

Goal: nobody can find out who wrote a post, not even us with every key.

- Each account has a random **author secret**. It is encrypted with a key made from the student's password, and for a signed-in
  session with a key made from the cookie. The site stores neither.
- A post stores `nonce.HMAC(author secret, nonce)`. The author's own session can recognise it. To everyone else it is noise, and two
  posts by one person can't be linked.
- "Me too" and reports work the same way: one per student, without a name.
- **The cost:** a forgotten password can't be reset without losing the link to your own posts, so there is no reset.
- **What it doesn't hide:** someone who controls the running server while a student is signed in could watch that session, and the
  server's own request logs can show addresses and times. Turn off or shorten those logs before going live.

## 6. Accounts and sessions (`src/auth/`)

- **Sign-up:** details, password (10 or more characters), a code sent to the email, authenticator app (required), then ten one-time
  recovery codes.
- **Emailed codes** (`src/auth/email.ts`): 6 digits, for signing up and for changing the address. No code is stored. It is worked out
  from the `lookup` key, the account, the address and the time, like an authenticator code, so it only fits the account and address it
  was sent for. It works for 10 to 20 minutes, and asking again within 10 minutes sends the same one. Limits per hour: 5 emails per
  address and per person, 10 tries per address. An address is claimed by whoever confirms it, so typing someone else's blocks nobody.
  Accounts from before this (2026-12-31) are not asked for a code.
- **Email is not a way in.** It never resets a password, so taking over a mailbox doesn't take over an account.
- **Sign-in:** password, then code. Between the two, the session can do nothing else and lasts 10 minutes. A code works once.
- **Limits per 15 minutes:** 5 wrong passwords per person and network, 30 per person, 200 per network, 5 wrong codes.
- **Sessions:** a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie (`__Host-session` over https). The database holds only its
  SHA-256. Ends after 30 idle minutes or 12 hours. New token at every step. Changing the password signs out other devices.
  The row has a MAC, so nobody can point a session at an admin or skip the code by editing it. A sign-in that is halfway ends too when
  the person signs out everywhere, changes the password or is disabled.
- **Roles:** `student` and `admin`. Every page and action calls `currentUser`, `requireStudent` or `requireAdmin`; hiding a button is not
  the check. Others get "not found" on admin pages. `src/proxy.ts` only redirects early.
- **Becoming an admin** (`src/domain/votes.ts`): the account is at least 3 days old with its authenticator set up, an admin suggests it, the
  person accepts, and then every active admin says yes. One no ends it, and it closes after 7 days. Age and state are checked again at
  the last vote. Removing an admin needs a yes from all the others, at least two. Admins can't be disabled, and enabling an old disabled
  admin gives back a student. Votes have a MAC, so one written into the database doesn't count. While any account row fails its check,
  nothing can pass: a damaged row may have been an admin who would say no.
- **The first admin:** `npm run make-admin`, which refuses while there is an active admin. Whoever has the database password and the
  master key can still get around all of this.
- **Headers:** content security policy, HSTS, no framing (`next.config.ts`). Scripts may be inline because Next.js puts its own into
  prepared pages.

## 7. Demo ideas

1. Open a row in the database: only ciphertext. Open the same complaint on the site: readable text.
   (The site itself no longer shows stored records. The Vault inspector was removed 2026-12-26.)
2. Change one row by hand, wait for a reload: the post is withheld. Sample #1228 is already like that.
3. Set your own `role` to `admin` in the database: the account stops working.
4. Rotate a key and watch the version and ciphertext change while the text stays.

## 8. Before real students use it

**Live since 2026-12-31** at https://ttc.indevoria.com, for the group's own testing first. Vercel project `try-to-complaint` (Node 24, functions
in `sin1`), Neon in Singapore, Resend for the codes. The live settings are in Vercel and in `.env.live` on Rafi's PC; `.env.local` stays on
the test database. It is deployed by hand from a clean copy of `main` with the Vercel CLI: pushing or merging changes nothing on the live site.
A change to the tables has to be run on Neon before the code that needs it goes live. The plan and what is left before students are invited:

- **Site** on Vercel and **database** on Neon, both in Singapore. **Domain** on Cloudflare, a subdomain set to "DNS only". **Email codes** through
  Resend, or Cloudflare Email Sending if its paid plan is there anyway.
- **Backup** of Neon to `noah` with `pg_dump` on a timer, over the direct connection. No live replication: it keeps Neon awake all month and
  would use up the free hours. `noah` is a copy to restore from, not a second live database.
- **When Neon's free hours run short:** move to its pay-as-you-go plan and set a spending limit.
- A new, empty database with a new `MASTER_KEY`. Never the sample accounts, their password is in this repo.
- `noah` itself: pending security updates.
- A copy of the live `MASTER_KEY` somewhere safe and separate from the backups.
- `name+2@` still counts as another address, so one mailbox can confirm several accounts.
- Resend's free plan sends 100 emails a day, which caps new accounts on a busy day.
- The reverse proxy must set `X-Forwarded-For` itself, because the sign-in limits use its last address.
