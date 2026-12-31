// Sessions, without JWT: a random token in the cookie, its SHA-256 in the database.
import { and, eq, gt, lt, ne, or, sql } from "drizzle-orm";
import { b64, unb64 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { sha256 } from "../crypto/sha256.ts";
import { db } from "../db/index.ts";
import { sessions, users } from "../db/schema.ts";
import { intact, open, write } from "../db/sealed.ts";
import { keyring } from "../kms/keys.ts";
import { lockAuthor, unlockAuthor } from "./author.ts";
import { endSessions, type User } from "./accounts.ts";
import { IDLE } from "./idle.ts";

export type Stage = "setup" | "code" | "full"; // password only: authenticator app not set up / code still needed / signed in
export type Session = { id: number; stage: Stage; user: User; author: Uint8Array };

const MINUTE = 60_000;
const SLACK = 5_000; // the last activity is written down at most this often, so it can be this much out of date
export const LONGEST = 12 * 60 * MINUTE;
const HALFWAY = 10 * MINUTE; // to finish the second step

const hashOf = (token: string) => b64(sha256(unb64(token)));

// `replaces` = the session this one takes over from: every step up gets a brand new token.
// `password` = the stored password the visitor was just checked against.
// Null when the sign-in was called off meanwhile: signed out everywhere, password changed or account disabled.
// Those lock the account's row before they end its sessions, and so does this, so neither can slip past the other.
export async function startSession(userId: number, stage: Stage, author: Uint8Array, replaces?: number, password?: string) {
  const token = random(32);
  return write(async (w) => {
    const user = await w.lock("users", userId);
    if (!user || user.disabledAt || (password !== undefined && user.password !== password)) return null;
    const now = Date.now();
    await w.tx.delete(sessions).where(or(
      and(eq(sessions.stage, "full"), lt(sessions.seenAt, new Date(now - IDLE - SLACK))),
      and(ne(sessions.stage, "full"), lt(sessions.createdAt, new Date(now - HALFWAY))),
      lt(sessions.createdAt, new Date(now - LONGEST)),
    ));
    const old = replaces === undefined ? [] : await w.tx.delete(sessions).where(eq(sessions.id, replaces)).returning({ id: sessions.id });
    if (stage === "full" && replaces !== undefined && !old.length) return null;
    await w.add("sessions", { tokenHash: b64(sha256(token)), userId, stage, authorSecret: lockAuthor(author, token), createdAt: new Date(now), seenAt: new Date(now) });
    return b64(token);
  });
}

export async function readSession(token: string, now = Date.now()): Promise<Session | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const [k, [row]] = await Promise.all([
    keyring(),
    db().select({ s: sessions, u: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.tokenHash, hashOf(token))),
  ]);
  if (!row || !intact(k, "sessions", row.s)) return null;
  const { s, u } = row;
  const user = open(k, "users", u);
  const age = now - s.createdAt.getTime(), idle = now - s.seenAt.getTime();
  const over = s.stage === "full" ? idle > IDLE + SLACK || age > LONGEST : age > HALFWAY; // connecting an app takes longer than a minute
  if (!user || user.disabledAt || over) return null;
  if (s.stage === "full" && idle > SLACK) await db().update(sessions).set({ seenAt: new Date(now) }).where(eq(sessions.id, s.id));
  return { id: s.id, stage: s.stage, user, author: unlockAuthor(s.authorSecret, unb64(token)) };
}

export async function endSession(token: string) {
  await db().delete(sessions).where(eq(sessions.tokenHash, hashOf(token)));
}
export const endAll = (userId: number) => write(async (w) => {
  await w.lock("users", userId);
  await endSessions(w, userId);
});
export async function countOthers(userId: number, id: number) {
  return (await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.userId, userId), eq(sessions.stage, "full"), gt(sessions.seenAt, new Date(Date.now() - IDLE - SLACK)), sql`${sessions.id} <> ${id}`))).length;
}
