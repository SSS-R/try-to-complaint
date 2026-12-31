// Accounts and passwords.
import { and, eq, lt, sql } from "drizzle-orm";
import { b64, base32, equal, unb64, utf8 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { hmac } from "../crypto/hmac.ts";
import { pbkdf2 } from "../crypto/pbkdf2.ts";
import { matchTotp } from "../crypto/totp.ts";
import { db } from "../db/index.ts";
import { recoveryCodes, sessions, throttle, users } from "../db/schema.ts";
import { open, write, type Row, type Writer } from "../db/sealed.ts";
import { keyring, type Keyring } from "../kms/keys.ts";
import { lockAuthor, newAuthorSecret, unlockAuthor } from "./author.ts";

export type User = Row<"users">; // opened: the text is readable
export type Details = { username: string; email: string; phone: string; department: string };

const ITERATIONS = 600_000; // OWASP's figure for PBKDF2-HMAC-SHA256

const nameHash = (k: Keyring, username: string) => k.lookup(`username ${username.toLowerCase()}`);
const mailHash = (k: Keyring, email: string) => k.lookup(`email ${email.toLowerCase()}`);
const taken = async (column: typeof users.usernameHash | typeof users.emailHash, hash: string, by?: number) =>
  (await db().select({ id: users.id }).from(users).where(eq(column, hash))).some((u) => u.id !== by);

// One slow PBKDF2 run gives two separate values: `check` is stored to recognise the password, `lock` opens the
// author secret and is never stored.
async function stretch(password: string, salt: Uint8Array, iterations: number) {
  const out = await pbkdf2(utf8(password.normalize("NFKC")), salt, iterations);
  return { check: hmac(out, utf8("password check")), lock: hmac(out, utf8("author lock")) };
}
async function passwordColumns(password: string, author: Uint8Array, iterations = ITERATIONS) {
  const salt = random(16);
  const { check, lock } = await stretch(password, salt, iterations);
  return { password: `${iterations}.${b64(salt)}.${b64(check)}`, authorSecret: lockAuthor(author, lock) };
}
async function unlock(user: Pick<User, "password" | "authorSecret">, password: string) {
  const [iterations, salt, check] = user.password.split(".");
  const got = await stretch(password, unb64(salt), Number(iterations));
  return equal(got.check, unb64(check)) ? unlockAuthor(user.authorSecret, got.lock) : null;
}

export type NewAccount = Details & { password: string; role?: "student" | "admin"; totp?: Uint8Array; confirmed?: boolean; iterations?: number };

// Which of the two unique things is taken, or the new account. The address is only claimed once a code proves it
// (confirmEmail), so nobody can block someone else by signing up with their email.
export async function createAccount(a: NewAccount) {
  const author = newAuthorSecret();
  const secrets = await passwordColumns(a.password, author, a.iterations);
  const k = await keyring(), emailHash = mailHash(k, a.email), now = a.confirmed ? new Date() : null;
  if (await taken(users.emailHash, emailHash)) return { taken: "email" as const };
  const values = {
    username: a.username, usernameHash: nameHash(k, a.username), email: a.email, emailHash: now ? emailHash : k.lookup(`unconfirmed ${a.username.toLowerCase()}`), emailAt: now,
    phone: a.phone, department: a.department, ...secrets, totp: b64(a.totp ?? random(20)), totpAt: now, role: a.role,
  };
  const row = await write((w) => w.add("users", values));
  return row ? { id: row.id, author } : { taken: "username" as const };
}

// The two things someone can do before their address is confirmed: correct it, or confirm it. Call confirmEmail after checkEmailCode.
export async function emailTaken(email: string) {
  return taken(users.emailHash, mailHash(await keyring(), email));
}
export const correctEmail = (userId: number, email: string) => write((w) => w.change("users", userId, { email }, (u) => !u.emailAt && !u.totpAt));
export async function confirmEmail(user: User) {
  const emailHash = mailHash(await keyring(), user.email);
  if (await taken(users.emailHash, emailHash, user.id)) return false;
  return write(async (w) => {
    const now = await w.lock("users", user.id);
    // The address may have been corrected in another tab since the code was checked.
    if (!now || now.emailAt || w.k.decrypt("details", now.email) !== user.email) return false;
    return w.change("users", user.id, { emailHash, emailAt: new Date() });
  });
}

export async function getUser(id: number) {
  const k = await keyring();
  const [row] = await db().select().from(users).where(eq(users.id, id));
  return row ? open(k, "users", row) : null;
}

// Takes as long for a name that does not exist, so the timing does not give away who has an account.
export async function checkPassword(username: string, password: string) {
  const k = await keyring();
  const [row] = await db().select().from(users).where(eq(users.usernameHash, nameHash(k, username)));
  const user = row && open(k, "users", row);
  if (!user) { await stretch(password, new Uint8Array(16), ITERATIONS); return null; }
  const author = await unlock(user, password);
  return author && !user.disabledAt ? { user, author } : null;
}

// `code` from the app or a recovery code. Each works once.
export async function checkCode(user: User, code: string, now = Date.now()) {
  const clean = code.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{6}$/.test(clean)) {
    const step = matchTotp(unb64(user.totp), clean, now);
    return step !== null && (await db().update(users).set({ totpStep: step }).where(and(eq(users.id, user.id), lt(users.totpStep, step))).returning({ id: users.id })).length === 1;
  }
  if (!user.totpAt) return false; // no recovery codes yet
  const hash = recoveryHash(await keyring(), user.id, clean);
  return (await db().delete(recoveryCodes).where(and(eq(recoveryCodes.userId, user.id), eq(recoveryCodes.hash, hash))).returning()).length === 1;
}

const recoveryHash = (k: Keyring, userId: number, code: string) => k.lookup(`recovery ${userId} ${code}`);

// Confirms the authenticator app and returns ten recovery codes. This is the only time they can be read.
export async function finishSetup(userId: number) {
  const codes = Array.from({ length: 10 }, () => base32(random(10)).slice(0, 10));
  const done = await write(async (w) => {
    if (!(await w.change("users", userId, { totpAt: new Date() }, (u) => Boolean(u.emailAt) && !u.totpAt))) return false;
    await w.tx.insert(recoveryCodes).values(codes.map((c) => ({ userId, hash: recoveryHash(w.k, userId, c) })));
    return true;
  });
  return done ? codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`) : null;
}
export async function recoveryLeft(userId: number) {
  return (await db().select({ hash: recoveryCodes.hash }).from(recoveryCodes).where(eq(recoveryCodes.userId, userId))).length;
}

// Names each column on purpose: spreading `d` would also store anything extra that came with it.
// A new address needs `confirmed`: the person typed the code that was sent to it.
export async function updateDetails(userId: number, { username, email, phone, department }: Details, confirmed = false) {
  const k = await keyring();
  const [usernameHash, emailHash] = [nameHash(k, username), mailHash(k, email)];
  if (await taken(users.usernameHash, usernameHash, userId)) return "username" as const;
  if (await taken(users.emailHash, emailHash, userId)) return "email" as const;
  if (!(await write((w) => w.change("users", userId, { username, email, phone, department, usernameHash, emailHash, ...(confirmed && { emailAt: new Date() }) }, (u) => confirmed || u.emailHash === emailHash)))) throw new Error("The account could not be changed.");
  return null;
}

// New salt, new hash, and the author secret locked again under the new password. Ends every other session.
// Returns what was wrong, or null. The code comes second, so a mistyped password doesn't use it up.
export async function changePassword(user: User, current: string, code: string, next: string, keepSession: number, iterations?: number) {
  const author = await unlock(user, current);
  if (!author) return "current" as const;
  if (!(await checkCode(user, code))) return "code" as const;
  const secrets = await passwordColumns(next, author, iterations);
  return write(async (w) => {
    if (!(await w.change("users", user.id, secrets, (u) => u.password === user.password))) return "current" as const; // changed on another device meanwhile
    await w.tx.delete(sessions).where(and(eq(sessions.userId, user.id), sql`${sessions.id} <> ${keepSession}`));
    return null;
  });
}
// Lock or change the account's row first, see startSession.
export const endSessions = (w: Writer, userId: number) => w.tx.delete(sessions).where(eq(sessions.userId, userId));

// Counts a try. False once there have been more than `max` within `minutes`.
export async function allow(what: string, max: number, minutes: number) {
  const key = (await keyring()).lookup(`throttle ${what}`);
  const until = new Date(Date.now() + minutes * 60_000);
  const over = sql`${throttle.until} < now()`;
  const [r] = await db().insert(throttle).values({ key, count: 1, until }).onConflictDoUpdate({
    target: throttle.key,
    set: { count: sql`case when ${over} then 1 else ${throttle.count} + 1 end`, until: sql`case when ${over} then excluded.until else ${throttle.until} end` },
  }).returning({ count: throttle.count });
  return r.count <= max;
}
export async function clearTries(what: string) {
  await db().delete(throttle).where(eq(throttle.key, (await keyring()).lookup(`throttle ${what}`)));
}
