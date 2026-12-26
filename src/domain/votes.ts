// Who becomes an admin, and who stops being one. No admin decides that alone: every active admin has to say yes, one no
// ends it, and it closes after a week. Each function returns an error message, or null when it worked.
import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import { endSessions } from "../auth/accounts.ts";
import { db } from "../db/index.ts";
import { motions, users, votes } from "../db/schema.ts";
import { intact, open, write, type Row, type Tx, type Writer } from "../db/sealed.ts";
import { keyring, type Keyring } from "../kms/keys.ts";
import { shortDate } from "./time.ts";

const DAY = 24 * 60 * 60_000;
export const MIN_AGE = 3 * DAY;
const OPEN_FOR = 7 * DAY;
const GONE = "That vote is closed, or something about the account changed. Reload to see the current state.";
const HOLD = "Votes are on hold: an account record looks damaged, so the count can't be trusted. Nothing was changed.";
const about = (kind: Kind) => (kind === "add" ? "making them an admin" : "removing them as admin");

type Kind = Row<"motions">["kind"];
type Reads = Pick<Tx, "select">;

const active = (u: Row<"users">) => u.role === "admin" && !u.disabledAt;

// Why this account can't become an admin now, or null.
export function blocker(u: Row<"users">, now = Date.now()) {
  if (u.role === "admin" || u.disabledAt) return "This account can't be suggested.";
  if (!u.totpAt) return "They haven't set up their authenticator app yet.";
  const from = u.createdAt.getTime() + MIN_AGE;
  return from > now ? `Too new. Can be suggested from ${shortDate(new Date(from))}.` : null;
}

// Who may vote. A row that fails its integrity check doesn't count as an admin, but it may have been one, so while there is
// any (`damaged`) nothing can pass. Otherwise damaging the others' rows would leave one admin to decide alone.
export async function roster(tx: Reads, k: Keyring) {
  const rows = await tx.select().from(users).orderBy(asc(users.id)), good = rows.filter((u) => intact(k, "users", u));
  return { admins: good.filter(active), damaged: good.length < rows.length };
}
async function openMotions(tx: Reads, k: Keyring) {
  return (await tx.select().from(motions).where(and(isNull(motions.outcome), gt(motions.closesAt, new Date()))).orderBy(asc(motions.id))).filter((m) => intact(k, "motions", m));
}
async function ballots(tx: Reads, k: Keyring, motionId: number) {
  return (await tx.select().from(votes).where(eq(votes.motionId, motionId)).orderBy(asc(votes.id))).filter((v) => intact(k, "votes", v));
}

// One vote at a time, so two last votes or two removals at the same moment can't both count on the other.
const inTurn = <T>(fn: (w: Writer) => Promise<T>) => write(async (w) => {
  await w.tx.execute(sql`select pg_advisory_xact_lock(447001)`);
  return fn(w);
});

// Carries out a vote that has all its yeses. A removal leaves fewer people to wait for, so it then looks again.
async function settle(w: Writer): Promise<void> {
  const { admins: all, damaged } = await roster(w.tx, w.k);
  if (damaged) return;
  const admins = all.map((u) => u.id);
  for (const m of await openMotions(w.tx, w.k)) {
    const add = m.kind === "add";
    const voters = admins.filter((id) => id !== m.userId);
    const yes = (await ballots(w.tx, w.k, m.id)).filter((v) => v.yes).map((v) => v.adminId);
    if ((add && !m.acceptedAt) || voters.length < (add ? 1 : 2) || !voters.every((id) => yes.includes(id))) continue;
    const done = await w.change("users", m.userId, { role: add ? "admin" : "student" }, (u) => (add ? !blocker(u) : active(u)));
    await w.change("motions", m.id, { outcome: done ? "passed" : "declined" });
    if (done) {
      await endSessions(w, m.userId);
      await w.add("auditLog", { adminId: yes[0], action: "role", userId: m.userId, detail: `${add ? "Student to Admin" : "Admin to Student"}. ${voters.length} of ${voters.length} said yes.` });
    }
    return settle(w);
  }
}

// Starts a vote. The admin who suggests it has said yes by doing so.
export function suggest(admin: number, userId: number, kind: Kind) {
  return inTurn(async (w) => {
    const { admins, damaged } = await roster(w.tx, w.k);
    const u = await w.lock("users", userId);
    if (!u || admin === userId || !admins.some((a) => a.id === admin)) return GONE;
    if (damaged) return HOLD;
    if (kind === "remove" && !active(u)) return GONE;
    if (kind === "remove" && admins.length < 3) return "Removing an admin takes a yes from at least two others.";
    const no = kind === "add" ? blocker(u) : null;
    if (no) return no;
    if ((await openMotions(w.tx, w.k)).some((m) => m.userId === userId)) return "There is already a vote about this account.";
    const m = await w.add("motions", { userId, kind, closesAt: new Date(Date.now() + OPEN_FOR) });
    await w.add("votes", { motionId: m!.id, adminId: admin, yes: true });
    await w.add("auditLog", { adminId: admin, action: "vote", userId, detail: `Suggested ${about(kind)}` });
    return null;
  });
}

// A yes can still be turned into a no while the vote is open. A no ends it, so it can't be turned back.
export function castVote(admin: number, motionId: number, yes: boolean) {
  return inTurn(async (w) => {
    const m = (await openMotions(w.tx, w.k)).find((x) => x.id === motionId);
    const { admins, damaged } = await roster(w.tx, w.k);
    if (!m || admin === m.userId || !admins.some((a) => a.id === admin)) return GONE;
    if (yes && damaged) return HOLD; // a no still counts: it only stops things
    if (yes && m.kind === "add" && !m.acceptedAt) return "They haven't accepted yet.";
    const mine = (await ballots(w.tx, w.k, motionId)).find((v) => v.adminId === admin);
    if (mine && yes) return null;
    if (!(mine ? await w.change("votes", mine.id, { yes }) : await w.add("votes", { motionId, adminId: admin, yes }))) return GONE;
    await w.add("auditLog", { adminId: admin, action: "vote", userId: m.userId, detail: `${yes ? "Yes" : "No"} to ${about(m.kind)}` });
    if (yes) await settle(w);
    else await w.change("motions", m.id, { outcome: "declined" });
    return null;
  });
}

// The person suggested as admin has the first word, and can still back out until the last admin has voted.
export function answerOffer(userId: number, accept: boolean) {
  return inTurn(async (w) => {
    const m = (await openMotions(w.tx, w.k)).find((x) => x.userId === userId && x.kind === "add");
    if (!m || (accept && m.acceptedAt)) return GONE;
    if (accept && (await roster(w.tx, w.k)).damaged) return HOLD;
    // The week starts again, so a late answer leaves the admins their full time.
    await w.change("motions", m.id, accept ? { acceptedAt: new Date(), closesAt: new Date(Date.now() + OPEN_FOR) } : { outcome: "declined" });
    await w.add("auditLog", { adminId: userId, action: "answer", detail: accept ? "Yes" : "No" });
    if (accept) await settle(w);
    return null;
  });
}

export async function getOffer(userId: number) {
  const m = (await openMotions(db(), await keyring())).find((x) => x.userId === userId && x.kind === "add");
  return m ? { accepted: m.acceptedAt !== null, closes: shortDate(m.closesAt) } : null;
}

export type OpenVote = { id: number; userId: number; kind: Kind; username: string; accepted: boolean; closes: string; yes: string[]; waiting: string[]; mine: "yes" | "ask" | "wait" | "self" };

// Open votes as one admin sees them. `mine`: said yes, has to vote, can't vote yet, or the vote is about them.
export async function getOpenVotes(admin: number): Promise<OpenVote[]> {
  const k = await keyring();
  const list = await openMotions(db(), k);
  if (!list.length) return [];
  const { admins, damaged } = await roster(db(), k);
  const name = (u: Row<"users">) => open(k, "users", u)!.username;
  return (await Promise.all(list.map(async (m): Promise<OpenVote | null> => {
    const [[target], cast] = await Promise.all([db().select().from(users).where(eq(users.id, m.userId)), ballots(db(), k, m.id)]);
    if (!intact(k, "users", target)) return null;
    const said = new Set(cast.filter((v) => v.yes).map((v) => v.adminId));
    const voters = admins.filter((a) => a.id !== m.userId);
    const accepted = m.kind === "remove" || m.acceptedAt !== null;
    return {
      id: m.id, userId: m.userId, kind: m.kind, username: name(target), accepted, closes: shortDate(m.closesAt),
      yes: voters.filter((a) => said.has(a.id)).map(name), waiting: [...voters.filter((a) => !said.has(a.id)).map(name), ...(damaged ? ["an account that failed its integrity check"] : [])],
      mine: m.userId === admin ? "self" : said.has(admin) ? "yes" : accepted ? "ask" : "wait",
    };
  }))).filter((v) => v !== null);
}
