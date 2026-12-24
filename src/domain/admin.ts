// What admins can do. Every change is written to the activity log in the same transaction. Callers check the
// role first (requireAdmin). Nothing here can say who wrote or reported something: see src/auth/author.ts.
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { endSessions } from "@/auth/accounts";
import { db } from "@/db";
import { auditLog, complaints, replies, reports, users } from "@/db/schema";
import { behind, open, write, type Writer } from "@/db/sealed";
import { addVersion, forgetKeys, keyring, retireOld } from "@/kms/keys";
import { KEY_PURPOSES, STATUS_LABEL, type BoardSlug, type KeyPurpose, type ReportReason, type Status } from "./boards.ts";
import { shortAgo } from "./time.ts";

export const OPEN: Status[] = ["submitted", "review"];
const DAMAGED = "Failed its integrity check";

const meToos = sql<number>`(select count(*)::int from me_too m where m.complaint_id = complaints.id)`;

// The most affected students first, then whoever has waited longest.
export async function getQueue({ board, status, limit = 50 }: { board?: BoardSlug; status?: Status; limit?: number } = {}) {
  const k = await keyring();
  const rows = await db().select({
    c: complaints, meToo: meToos,
    reports: sql<number>`(select count(*)::int from reports r where r.complaint_id = complaints.id and r.resolved_at is null)`,
  }).from(complaints)
    .where(and(board && eq(complaints.board, board), status ? eq(complaints.status, status) : inArray(complaints.status, OPEN)))
    .orderBy(desc(meToos), asc(complaints.createdAt)).limit(limit);
  const now = new Date();
  return rows.map(({ c, meToo, reports }) => ({
    id: c.id, title: open(k, "complaints", c)?.title ?? DAMAGED, board: c.board, status: c.status, hidden: c.hiddenAt !== null, meToo, reports, ago: shortAgo(c.createdAt, now),
  }));
}

// `from` is the status the admin was looking at: if another admin changed it meanwhile, nothing happens.
export function changeStatus(admin: number, id: number, from: Status, to: Status, note: string | null) {
  if (from === to || to === "submitted") return Promise.resolve(false);
  return write(async (w) => {
    if (!(await w.change("complaints", id, { status: to }, (c) => c.status === from))) return false;
    await w.add("statusEvents", { complaintId: id, status: to, note });
    await w.add("auditLog", { adminId: admin, action: "status", complaintId: id, detail: `${STATUS_LABEL[from]} to ${STATUS_LABEL[to]}` });
    return true;
  });
}

export type Target = { complaintId: number; replyId: number | null };
const openReports = (t: Target) => and(eq(reports.complaintId, t.complaintId), t.replyId === null ? isNull(reports.replyId) : eq(reports.replyId, t.replyId), isNull(reports.resolvedAt));

async function closeReports(w: Writer, t: Target, outcome: "hidden" | "dismissed") {
  let closed = 0;
  for (const { id } of await w.tx.select({ id: reports.id }).from(reports).where(openReports(t))) if (await w.change("reports", id, { resolvedAt: new Date(), outcome })) closed++;
  return closed;
}

export function hide(admin: number, t: Target, reason: string | null) {
  return write(async (w) => {
    const now = new Date();
    const done = t.replyId === null
      ? await w.change("complaints", t.complaintId, { hiddenAt: now, hiddenReason: reason }, (c) => !c.hiddenAt)
      : await w.change("replies", t.replyId, { hiddenAt: now }, (r) => r.complaintId === t.complaintId && !r.hiddenAt);
    if (!done) return false;
    await closeReports(w, t, "hidden");
    await w.add("auditLog", { adminId: admin, action: "hide", ...t, detail: reason });
    return true;
  });
}

export function restore(admin: number, t: Target) {
  return write(async (w) => {
    const done = t.replyId === null
      ? await w.change("complaints", t.complaintId, { hiddenAt: null, hiddenReason: null }, (c) => c.hiddenAt !== null)
      : await w.change("replies", t.replyId, { hiddenAt: null }, (r) => r.complaintId === t.complaintId && r.hiddenAt !== null);
    if (!done) return false;
    await w.add("auditLog", { adminId: admin, action: "restore", ...t });
    return true;
  });
}

export function dismissReports(admin: number, t: Target) {
  return write(async (w) => {
    if (!(await closeReports(w, t, "dismissed"))) return false;
    await w.add("auditLog", { adminId: admin, action: "dismiss", ...t });
    return true;
  });
}

export type Reported = Target & { title: string; body: string; ago: string; reasons: Partial<Record<ReportReason, number>>; notes: string[]; total: number };

// Open reports, one entry per reported post or reply, most reported first.
export async function getReports(): Promise<Reported[]> {
  const k = await keyring();
  const rows = await db().select({ r: reports, c: complaints, reply: replies })
    .from(reports).innerJoin(complaints, eq(complaints.id, reports.complaintId)).leftJoin(replies, eq(replies.id, reports.replyId))
    .where(isNull(reports.resolvedAt)).orderBy(asc(reports.createdAt));
  const now = new Date();
  const byTarget = new Map<string, Reported>();
  for (const { r, c, reply } of rows) {
    const key = `${r.complaintId}-${r.replyId}`;
    const post = open(k, "complaints", c);
    const t = byTarget.get(key) ?? {
      complaintId: r.complaintId, replyId: r.replyId, title: post?.title ?? DAMAGED, body: (reply ? open(k, "replies", reply) : post)?.body ?? DAMAGED,
      ago: shortAgo(r.createdAt, now), reasons: {}, notes: [], total: 0,
    };
    const note = open(k, "reports", r)?.note;
    t.reasons[r.reason] = (t.reasons[r.reason] ?? 0) + 1;
    if (note) t.notes.push(note);
    t.total++;
    byTarget.set(key, t);
  }
  return [...byTarget.values()].sort((a, b) => b.total - a.total);
}

export async function getHidden() {
  const [k, posts, answers] = await Promise.all([
    keyring(),
    db().select().from(complaints).where(isNotNull(complaints.hiddenAt)),
    db().select({ r: replies, c: complaints }).from(replies).innerJoin(complaints, eq(complaints.id, replies.complaintId)).where(isNotNull(replies.hiddenAt)),
  ]);
  const now = new Date();
  return [
    ...posts.map((c) => { const p = open(k, "complaints", c); return { complaintId: c.id, replyId: null as number | null, title: p?.title ?? DAMAGED, body: p?.body ?? DAMAGED, reason: p?.hiddenReason ?? null, at: c.hiddenAt! }; }),
    ...answers.map(({ r, c }) => ({ complaintId: c.id, replyId: r.id, title: open(k, "complaints", c)?.title ?? DAMAGED, body: open(k, "replies", r)?.body ?? DAMAGED, reason: null, at: r.hiddenAt! })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).map(({ at, ...t }) => ({ ...t, ago: shortAgo(at, now) }));
}

export async function countOpenReports() {
  const [r] = await db().select({ n: sql<number>`count(distinct (complaint_id, reply_id))::int` }).from(reports).where(isNull(reports.resolvedAt));
  return r.n;
}

// Accounts only. Usernames are encrypted, so the search happens here.
// ponytail: opens every account once (about 4 ms each), then from memory.
export async function getUsers({ q, limit = 50 }: { q?: string; limit?: number } = {}) {
  const k = await keyring();
  const rows = await db().select().from(users).orderBy(desc(users.role), asc(users.id));
  return rows
    .map((u) => ({ id: u.id, username: open(k, "users", u)?.username ?? DAMAGED, role: u.role, joined: u.createdAt.toISOString(), disabled: u.disabledAt !== null }))
    .filter((u) => !q || u.username.toLowerCase().includes(q.toLowerCase())).slice(0, limit);
}

// Admins cannot change their own account, so there is always at least one working admin left.
export function setDisabled(admin: number, userId: number, off: boolean) {
  if (admin === userId) return Promise.resolve(false);
  return write(async (w) => {
    if (!(await w.change("users", userId, { disabledAt: off ? new Date() : null }, (u) => (u.disabledAt === null) === off))) return false;
    await endSessions(w, userId);
    await w.add("auditLog", { adminId: admin, action: off ? "disable" : "enable", userId });
    return true;
  });
}

export function setRole(admin: number, userId: number, role: "student" | "admin") {
  if (admin === userId) return Promise.resolve(false);
  return write(async (w) => {
    if (!(await w.change("users", userId, { role }, (u) => u.role !== role))) return false;
    await endSessions(w, userId);
    await w.add("auditLog", { adminId: admin, action: "role", userId, detail: role === "admin" ? "Student to Admin" : "Admin to Student" });
    return true;
  });
}

// `before` = the last line already on screen. Reads one line more than asked, so the page knows whether there are older ones.
export async function getLog(before?: number, limit = 50) {
  const [k, rows] = await Promise.all([
    keyring(),
    db().select().from(auditLog).where(before ? lt(auditLog.id, before) : undefined).orderBy(desc(auditLog.id)).limit(limit),
  ]);
  const ids = [...new Set(rows.flatMap((r) => (r.userId ? [r.adminId, r.userId] : [r.adminId])))];
  const names = new Map((await db().select().from(users).where(inArray(users.id, ids))).map((u) => [u.id, open(k, "users", u)?.username ?? `account ${u.id}`]));
  return rows.map((r) => {
    const line = open(k, "auditLog", r);
    return { ...r, detail: line ? line.detail : DAMAGED, admin: names.get(r.adminId)!, user: r.userId ? names.get(r.userId)! : null };
  });
}

export async function getKeys() {
  const k = await keyring();
  return Promise.all(KEY_PURPOSES.map(async (purpose) => ({
    purpose, waiting: (await behind(k, purpose)).length,
    versions: k.rows.filter((r) => r.purpose === purpose).reverse().map((r) => ({ version: r.version, status: r.status, fingerprint: r.fingerprint, created: r.createdAt.toISOString() })),
  })));
}

// Makes a new key version and moves every row onto it. Safe to stop halfway: rows on the old key stay readable,
// and `fresh: false` carries on with what is left. The old key retires only when nothing needs it any more.
// ponytail: one row at a time while the admin waits, a few seconds per hundred posts. Make it a background job if that hurts.
export async function rotate(admin: number, purpose: KeyPurpose, fresh = true) {
  if (purpose === "lookup") return null;
  if (fresh) {
    await write(async (w) => {
      const version = await addVersion(w.tx, purpose);
      await w.add("auditLog", { adminId: admin, action: "rotate", detail: `${purpose} key, version ${version}` });
    });
  }
  forgetKeys();
  let stuck = 0;
  const rows = await behind(await keyring(), purpose);
  for (const { name, id } of rows) if (!(await write((w) => w.renew(name, id)))) stuck++;
  if (!stuck) await db().transaction((tx) => retireOld(tx, purpose));
  forgetKeys();
  return { moved: rows.length - stuck, stuck };
}
