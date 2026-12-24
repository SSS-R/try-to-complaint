# Try To Complaint

An anonymous campus complaint portal, our CSE447 lab project. Unofficial, not run by BRAC University.

| Read this | For |
|---|---|
| [docs/FEATURES.md](docs/FEATURES.md) | what it does and the build order |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | how the crypto, keys, accounts and data fit together |
| [FINDINGS.md](FINDINGS.md), [CREDITS.md](CREDITS.md) | what we learned, what we borrowed |

## Run it

1. `npm install`
2. Put two lines in `.env.local`, and never commit that file:
   - `DATABASE_URL=postgres://...` (ours is on `noah`, over Tailscale)
   - `MASTER_KEY=...` It must be **the same key as everyone else who uses this database**. For a new, empty database, `npm run keys:master` makes one.
3. New, empty database only: `node --env-file=.env.local node_modules/drizzle-kit/bin.cjs migrate`, then `npm run db:seed` for sample data.
4. `npm run dev`, then open http://localhost:3000/d

**Lose the master key and nothing encrypted in the database can be read again.** Keep a copy away from the database.

## Sample accounts (test database only)

`student_7f2c`, `sample_reader`, `sample_writer` and `sample_admin`. The password is `SAMPLE_PASSWORD` in `src/db/seed.ts`.
All four share one authenticator key. Add it to your app by hand once: `OR2GGIDTMFWXA3DFEBQXA4BAONSWG4TF`

A code works once per account, so wait for the next one if you sign in twice within 30 seconds.

## Commands

| Command | What it does |
|---|---|
| `npm test` | crypto against published values, plus accounts, posts, admin and tampering, on a throwaway in-memory database |
| `npm run make-admin -- <username>` | turns a registered account into the first admin; after that, use Admin, Users |
| `npm run db:generate` | after changing `src/db/schema.ts`; then run the command in step 3 |

## Where things are

- `src/crypto`: every algorithm, written by us. ESLint blocks any crypto library or built-in here and in the rest of the app.
- `src/kms/keys.ts`: makes, stores and rotates keys.
- `src/db/sealed.ts`: the only way into protected tables. Encrypts and signs on write, checks and decrypts on read.
- `src/auth`: accounts, two-step sign-in, sessions, and proof of who wrote a post.
- `src/domain`: complaints and admin rules.
- `src/app/d`: the site. `/a`, `/b` and `/c` are the design directions we did not pick.
