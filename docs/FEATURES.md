# Basic features (approved by Rafi 2026-12-24)

Design D, first version. **Screen** is how things stood when this list was approved: ✅ already designed,
➕ needed a new screen or control. **Security shown** is what each feature demonstrates.

## 1. Student

| # | Feature | Screen | Security shown |
|---|---|---|---|
| S1 | Post a complaint: board, title, text. It gets a public number. | ✅ | Encrypted text (EC-ElGamal), MAC |
| S2 | Read the feed: 7 boards, sorted Hot / New / Resolved | ✅ | Decrypt and MAC check on every read |
| S3 | Search titles and text | ✅ | Decrypted on the server, nothing readable in the database |
| S4 | Open a complaint: full text, status history, replies | ✅ | Integrity check: a changed record is withheld |
| S5 | "Me too": one per student, can be undone | ✅ | Who pressed is stored as an HMAC, not a name |
| S6 | Reply, and reply to a reply, always as "Anonymous student" | ✅ | Encrypted text, MAC |
| S7 | My complaints, visible only to me | ✅ | Author proof only the student's own session can check |
| S8 | Edit or withdraw my complaint while it is still Submitted. Shows "Edited". | ➕ | Only the author can do it |
| S9 | Inbox: status changes and official replies on my complaints | ✅ | Only the author can see it |
| S10 | Report a post or reply (abuse, names someone, spam) | ➕ | Reporter stays anonymous too |
| S11 | "Already posted?" Similar complaints shown while typing the title | ➕ | none |

## 2. Account

| # | Feature | Screen | Security shown |
|---|---|---|---|
| A1 | Register: username, email, phone, department, password | ➕ | Encrypted details (RSA), salted hash |
| A2 | Set up the authenticator app (QR code) and recovery codes | ➕ | Two-step sign-in (TOTP) |
| A3 | Sign in (2 steps), sign out, sign out everywhere | ✅ sign-in, ➕ sign-out | Secure sessions |
| A4 | View and edit profile | ✅ | Encrypted details |
| A5 | Change password | ➕ | New salt and hash, other sessions ended |

## 3. Admin

| # | Feature | Screen | Security shown |
|---|---|---|---|
| M1 | Queue of all complaints, filtered by board and status, most "Me too" first | ➕ | Admin-only access |
| M2 | Change status, with a note that shows in the status history | ➕ | Logged |
| M3 | Answer a complaint, as "Admin" or passed on "From the IT office" (changed 2026-12-26, was "Official response") | ✅ look, ➕ control | Encrypted text, MAC |
| M4 | Reported posts: hide, restore, or dismiss the report. Hidden posts stay in the database. | ➕ | Logged |
| M5 | Users: list, disable. Never shows what a user posted. | ➕ | Role-based access |
| M6 | Keys: see versions, rotate | ➕ | Key management |
| M7 | Activity log of admin actions | ➕ | Audit trail |
| M8 | Making or removing an admin takes a vote by all admins (added 2026-12-26, replaces "change role") | ➕ | No single admin can hand out or take away rights |

## 4. Not in the first version

Photo uploads, email or push notifications, private messages, following a post, charts, a Bangla
interface (posting in Bangla already works), and a phone app. "Follow updates" comes out of the ⋮ menu
until it does something.

## 5. Decisions (my default is used unless you change it)

| # | Question | Default |
|---|---|---|
| D1 | Who can read complaints? | Signed-in students only. The landing page shows sample posts. |
| D2 | Who can register? | Only `@g.bracu.ac.bd` emails. Proving the address is real needs an emailed code, added before going live. |
| D3 | Do posts wait for approval? | No. They appear at once, and M4 deals with bad ones. |
| D4 | What if a complaint names a person? | The form warns against it, students can report it, and admins can hide it. |
| D5 | Does an office (IT, transport) get its own role? | Not now. An admin passes the answer on and the reply names the office. If an office joins later: a role for its own boards that can answer and set a status, nothing else. |

## 6. Build order

1. ✅ **Posts** (done 2026-12-24): S1 to S9.
2. ✅ **Admin** (done 2026-12-24): M1 to M5 and M7, plus S10 and S11.
3. ✅ **Accounts and security** (done 2026-12-24): A1 to A5, M6 and the crypto underneath.

Everything above is built. What is left before real students use it is in [ARCHITECTURE.md](ARCHITECTURE.md), section 8.
