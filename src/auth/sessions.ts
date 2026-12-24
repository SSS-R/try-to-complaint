// Sessions, without JWT: a random token in the cookie, its SHA-256 in the database.
import { and, eq, lt, or, sql } from "drizzle-orm";
import { b64, unb64 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { sha256 } from "../crypto/sha256.ts";
import { db } from "../db/index.ts";
import { sessions, users } from "../db/schema.ts";
import { open } from "../db/sealed.ts";
import { keyring } from "../kms/keys.ts";
import { lockAuthor, unlockAuthor } from "./author.ts";
import type { User } from "./accounts.ts";

export type Stage = "setup" | "code" | "full"; // password only: authenticator app not set up / code still needed / signed in
export type Session = { id: number; stage: Stage; user: User; author: Uint8Array };

const MINUTE = 60_000;
export const IDLE = 30 * MINUTE;
export const LONGEST = 12 * 60 * MINUTE;
const HALFWAY = 10 * MINUTE; // to finish the second step

const hashOf = (token: string) => b64(sha256(unb64(token)));

// `replaces` = the session this one takes over from: every step up gets a brand new token.
export async function startSession(userId: number, stage: Stage, author: Uint8Array, replaces?: number) {
  const token = random(32);
  await db().transaction(async (tx) => {
    const now = Date.now();
    await tx.delete(sessions).where(or(
      lt(sessions.seenAt, new Date(now - IDLE)), lt(sessions.createdAt, new Date(now - LONGEST)),
      replaces === undefined ? undefined : eq(sessions.id, replaces),
    ));
    await tx.insert(sessions).values({ tokenHash: b64(sha256(token)), userId, stage, authorSecret: lockAuthor(author, token), createdAt: new Date(now), seenAt: new Date(now) });
  });
  return b64(token);
}

export async function readSession(token: string, now = Date.now()): Promise<Session | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const [k, [row]] = await Promise.all([
    keyring(),
    db().select({ s: sessions, u: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.tokenHash, hashOf(token))),
  ]);
  if (!row) return null;
  const { s, u } = row;
  const user = open(k, "users", u);
  const age = now - s.createdAt.getTime(), idle = now - s.seenAt.getTime();
  if (!user || user.disabledAt || idle > IDLE || age > (s.stage === "full" ? LONGEST : HALFWAY)) return null;
  if (s.stage === "full" && idle > MINUTE) await db().update(sessions).set({ seenAt: new Date(now) }).where(eq(sessions.id, s.id));
  return { id: s.id, stage: s.stage, user, author: unlockAuthor(s.authorSecret, unb64(token)) };
}

export async function endSession(token: string) {
  await db().delete(sessions).where(eq(sessions.tokenHash, hashOf(token)));
}
export async function endAll(userId: number) {
  await db().delete(sessions).where(eq(sessions.userId, userId));
}
export async function countOthers(userId: number, id: number) {
  return (await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.userId, userId), eq(sessions.stage, "full"), sql`${sessions.id} <> ${id}`))).length;
}
