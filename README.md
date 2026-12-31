# Try To Complaint

An anonymous campus complaint portal, our CSE447 lab project. Unofficial, not run by BRAC University.

| Read this | For |
|---|---|
| [SETUP.md](SETUP.md) | running it on your PC and signing in |
| [docs/HANDBOOK.md](docs/HANDBOOK.md) | understanding the code when you know Python and not TypeScript |
| [docs/FEATURES.md](docs/FEATURES.md) | what it does and the build order |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | how the crypto, keys, accounts and data fit together |
| [FINDINGS.md](FINDINGS.md), [CREDITS.md](CREDITS.md) | what we learned, what we borrowed |

## Run it

Joining the group? Follow [SETUP.md](SETUP.md): it covers running the site, signing in and the sample accounts.

Starting with a **new, empty** database instead of the shared one:

1. Put its `DATABASE_URL=postgres://...` in `.env.local`. For sample data, its name must end in `_dev`.
2. `npm run keys:master` adds a new `MASTER_KEY` to the same file.
3. `node --env-file=.env.local node_modules/drizzle-kit/bin.cjs migrate` creates the tables, then `npm run db:seed` adds sample data.

**Lose the master key and nothing encrypted in the database can be read again.** Keep a copy away from the database.

## Commands

| Command | What it does |
|---|---|
| `npm test` | crypto against published values, plus accounts, posts, admin and tampering, on a throwaway in-memory database |
| `npm run make-admin -- <username>` | turns a registered account into the first admin. Refuses once there is one: after that the admins vote under Admin, Users |
| `npm run db:generate` | after changing `src/db/schema.ts`; then create the tables as above |

## Where things are

- `src/crypto`: every algorithm, written by us. ESLint blocks any crypto library or built-in here and in the rest of the app.
- `src/kms/keys.ts`: makes, stores and rotates keys.
- `src/db/sealed.ts`: the only way into protected tables. Encrypts and signs on write, checks and decrypts on read.
- `src/auth`: accounts, two-step sign-in, sessions, and proof of who wrote a post.
- `src/domain`: complaints and admin rules.
- `src/app/(site)`: the site. The brackets keep the folder's name out of the address.
