# Setup guide for the team

How to run Try To Complaint on your own PC and sign in. Allow about 20 minutes the first time.

## What you need first

| | Where it comes from |
|---|---|
| Access to this repo | Accept the GitHub invite in your email |
| [Node.js 24](https://nodejs.org) and [Git](https://git-scm.com) | Install both, then check with `node -v` (should start with `v24`) |
| [Tailscale](https://tailscale.com/download) | Our database is on Rafi's home server, `noah`, and can only be reached through Tailscale. Install it, sign in, then open Rafi's invite link for `noah` |
| Two secret lines, `DATABASE_URL` and `MASTER_KEY` | Rafi sends these privately |
| An authenticator app on your phone | Google Authenticator, Microsoft Authenticator or similar |

## Run it

Type these in a terminal, one at a time.

1. Get the code:
   ```
   git clone https://github.com/SSS-R/try-to-complaint.git
   ```
2. Go into the folder:
   ```
   cd try-to-complaint
   ```
3. Install the packages. It will mention a few "moderate vulnerabilities". They are in a developer tool, so leave them, and **don't** run `npm audit fix --force`: it breaks the project.
   ```
   npm install
   ```
4. In that folder, make a file named exactly `.env.local` and paste in the two lines Rafi sent:
   ```
   DATABASE_URL=...
   MASTER_KEY=...
   ```
   In Notepad, choose **Save as type: All files**, or it becomes `.env.local.txt` and won't work.
5. Make sure Tailscale is connected, then start the site:
   ```
   npm run dev
   ```
6. Open http://localhost:3000/d. Press `Ctrl+C` in the terminal to stop it.

## Sign in

Signing in takes two steps: a password, then a 6-digit code from your authenticator app.

### Your own account (best for everyday use)

1. Open http://localhost:3000/d/sign-up and fill in the form. The email must end in `@g.bracu.ac.bd`.
2. Type the code sent to your email. Without a `RESEND_API_KEY` in `.env.local` no email goes out: the code is printed in the terminal
   where `npm run dev` is running. You don't need the key.
3. Scan the QR code with your authenticator app and type the code it shows.
4. Save the 10 recovery codes. You only see them once.

**A forgotten password can't be reset.** That is on purpose: your password is what proves your posts are yours.

### Sample accounts (for trying things quickly)

| Username | Role |
|---|---|
| `student_7f2c` | Student with complaints already posted |
| `sample_writer`, `sample_reader` | Students |
| `sample_admin` | Admin: opens the Admin pages |

- Password for all four: `sample-pass-447`
- Authenticator key for all four: `OR2GGIDTMFWXA3DFEBQXA4BAONSWG4TF`

Add the key to your app once: **+**, then **Enter a setup key**, any account name, paste the key, and keep **Time based**.

These only protect made-up data. Never use this password or key for anything real.

### Making your own account an admin

No admin can do this alone:

1. Your account has to be at least 3 days old.
2. An admin (`sample_admin`, for example) opens **Admin**, then **Users**, and presses **Suggest as admin** next to your username.
3. You accept in your **Inbox**.
4. Every other admin votes yes under **Admin**, **Users**, within 7 days. One no ends it.

Admins can't post complaints, so keep a student account as well.

## Please be careful

- **Never put `.env.local` in GitHub, a group chat or a screenshot.** Git already ignores it. Anyone with those two lines can read everything encrypted in the database.
- **We all share one database.** What you post, hide or change shows up for everyone. Rotating a key affects everyone too.
- **Don't run `npm run keys:master`** if you use the shared database. You need the same key as the rest of us, not a new one.
- **Don't change the database tables** without telling the group first.

## If something goes wrong

| What you see | What to do |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Use Command Prompt instead of PowerShell |
| `DATABASE_URL is not set` or `MASTER_KEY is not set` | `.env.local` is missing, misnamed or in the wrong folder. Fix it, then restart `npm run dev` |
| `Key details v1 failed its integrity check` | Your `MASTER_KEY` is not the shared one. Copy it again, all on one line |
| Pages hang for about 5 seconds, then fail with a connection error | Connect Tailscale and check that `noah` is in its device list. If its address there differs from the one in `DATABASE_URL`, use the one Tailscale shows you |
| `column "email_at" does not exist` | The database is older than the code. Ask Rafi to update its tables |
| "That code didn't work" | Each code works once per account. Wait for the next one. If it keeps failing, turn on automatic date and time on your phone |
| "Too many tries" | Wait 15 minutes |
| `Port 3000 is in use` | The site is already running in another terminal. Close that one, or use the new address it prints |

## Getting the latest version

```
git pull
```
Then run `npm install` again, in case the packages changed.

## Tests

`npm test` runs all of them in memory. It never touches the shared database, so run it whenever you like.
