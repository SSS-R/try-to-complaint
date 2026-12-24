// Complaints, replies, Me too, reports and the inbox. Encryption and integrity live in src/db/sealed.ts;
// who wrote what lives in src/auth/author.ts.
import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { meTooTag, reportTag, signAuthor, wroteIt, type Reader } from "@/auth/author";
import { CHUNK } from "@/crypto/elgamal";
import { hex, unb64 } from "@/crypto/bytes";
import { db } from "@/db";
import { complaints, meToo, replies, statusEvents, users } from "@/db/schema";
import { open, write } from "@/db/sealed";
import { keyring, type Keyring } from "@/kms/keys";
import type { StoredRecord } from "@/mock/data";
import { STATUS_LABEL, boardName, type BoardSlug, type ReportReason, type Status } from "./boards.ts";
import { rankSimilar } from "./similar.ts";
import { shortAgo } from "./time.ts";
import { parseId, type ComplaintInput } from "./validate.ts";

export type TimelineEvent = { at: string; status: Status; note: string | null };

// What a page may know about a complaint. There is no author in it, on purpose.
export type Post = {
  id: number;
  board: BoardSlug;
  title: string;
  body: string; // empty when the integrity check fails
  status: Status;
  timeline: TimelineEvent[];
  ago: string;
  edited: boolean;
  meToo: number; // everyone except the reader
  meTooOn: boolean;
  replyCount: number;
  editable: boolean; // the reader wrote it, it is still Submitted and not hidden
  reportable: boolean; // the reader did not write it
  hidden: boolean; // by an admin: only admins and the author still see it
  hiddenAt: string | null;
  hiddenReason: string | null;
  stored: StoredRecord;
};
export type ReplyNode = { id: number; official: boolean; hidden: boolean; damaged: boolean; body: string; ago: string; replies: ReplyNode[] };
export type Sort = "hot" | "new" | "resolved";

// Deepest level a reply can sit at. The page indents every level.
export const MAX_DEPTH = 4;

const meToos = sql<number>`(select count(*)::int from me_too m where m.complaint_id = complaints.id)`;

const select = () => db().select({
  c: complaints, meToos,
  replyCount: sql<number>`(select count(*)::int from replies r where r.complaint_id = complaints.id)`,
}).from(complaints).$dynamic();

// What the database really holds for this complaint, for the Vault inspector.
function storedRecord(k: Keyring, c: typeof complaints.$inferSelect, macValid: boolean): StoredRecord {
  const data = unb64(c.body.slice(c.body.indexOf(".") + 1));
  const key = k.about("content", c.body);
  return {
    table: "complaints", algorithm: "EC-ElGamal · P-256", keyVersion: key?.version ?? 0, keyFingerprint: key?.fingerprint ?? "unknown",
    chunks: Array.from({ length: Math.ceil(data.length / CHUNK) }, (_, i) => hex(data.subarray(i * CHUNK, (i + 1) * CHUNK))),
    mac: hex(unb64(c.mac.slice(c.mac.indexOf(".") + 1))), macValid,
  };
}

async function toPosts(me: Reader, rows: Awaited<ReturnType<typeof select>>): Promise<Post[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.c.id);
  const [k, events, mine] = await Promise.all([
    keyring(),
    db().select().from(statusEvents).where(inArray(statusEvents.complaintId, ids)).orderBy(asc(statusEvents.at), asc(statusEvents.id)),
    db().select().from(meToo).where(inArray(meToo.tag, ids.map((id) => meTooTag(me, id)))),
  ]);
  const now = new Date(), on = new Set(mine.map((m) => m.complaintId));
  return rows.map(({ c, meToos, replyCount }) => {
    const plain = open(k, "complaints", c);
    const history = events.filter((e) => e.complaintId === c.id).map((e) => open(k, "statusEvents", e));
    // One bad row in the history means the record can't be trusted either.
    const good = plain !== null && history.every((e) => e !== null);
    const wrote = wroteIt(me, c.authorTag);
    return {
      id: c.id, board: c.board, title: good ? plain.title : "This complaint failed its integrity check", body: good ? plain.body : "", status: c.status,
      timeline: history.flatMap((e) => (e ? [{ at: e.at.toISOString(), status: e.status, note: e.note }] : [])),
      ago: shortAgo(c.createdAt, now), edited: c.editedAt !== null, meToo: meToos - (on.has(c.id) ? 1 : 0), meTooOn: on.has(c.id), replyCount,
      editable: wrote && c.status === "submitted" && good && !c.hiddenAt, reportable: !wrote,
      hidden: c.hiddenAt !== null, hiddenAt: c.hiddenAt?.toISOString() ?? null, hiddenReason: good ? plain.hiddenReason : null,
      stored: storedRecord(k, c, good),
    };
  });
}

// The reader's own complaint numbers. The database can't answer this: only the reader's secret can.
// ponytail: tries every complaint, about 5 microseconds each. Fine into the tens of thousands.
async function myIds(me: Reader) {
  const rows = await db().select({ id: complaints.id, authorTag: complaints.authorTag }).from(complaints);
  return rows.filter((r) => wroteIt(me, r.authorTag)).map((r) => r.id);
}

export type Filter = { board?: BoardSlug; sort?: Sort; mine?: boolean; q?: string; limit?: number };

export async function listPosts(me: Reader, { board, sort = "hot", mine, q, limit = 20 }: Filter = {}) {
  const query = select()
    .where(and(
      board && eq(complaints.board, board),
      mine ? inArray(complaints.id, await myIds(me)) : isNull(complaints.hiddenAt),
      sort === "resolved" ? eq(complaints.status, "resolved") : undefined,
    ))
    .orderBy(...(sort === "hot" ? [desc(meToos)] : []), desc(complaints.createdAt), desc(complaints.id));
  if (!q) return toPosts(me, await query.limit(limit));
  // Encrypted text can't be searched by the database, so the search happens here.
  // ponytail: opens every post in view once, then from memory. Add a word index in memory if posts reach the thousands.
  const text = q.toLowerCase(), number = parseId(q.replace(/^#/, ""));
  const rows = await query, k = await keyring();
  return toPosts(me, rows.filter(({ c }) => {
    const plain = open(k, "complaints", c);
    return c.id === number || (plain && (plain.title.toLowerCase().includes(text) || plain.body.toLowerCase().includes(text)));
  }).slice(0, limit));
}

export async function getPost(me: Reader, id: number) {
  const rows = await select().where(eq(complaints.id, id));
  const [post] = await toPosts(me, rows.filter(({ c }) => !c.hiddenAt || me.admin || wroteIt(me, c.authorTag)));
  return post ?? null;
}

export async function countPosts(board: BoardSlug) {
  const [r] = await db().select({ n: count() }).from(complaints).where(and(eq(complaints.board, board), isNull(complaints.hiddenAt)));
  return r.n;
}

export function createPost(me: Reader, input: ComplaintInput) {
  return write(async (w) => {
    const { id } = (await w.add("complaints", { ...input, authorTag: signAuthor(me) }))!;
    await w.add("statusEvents", { complaintId: id, status: "submitted" });
    return id;
  });
}

// Who may change a post, checked on the locked row in the same transaction as the change.
const ownOpen = (me: Reader) => (c: typeof complaints.$inferSelect) => wroteIt(me, c.authorTag) && c.status === "submitted" && !c.hiddenAt;

export const updatePost = (me: Reader, id: number, input: ComplaintInput) =>
  write((w) => w.change("complaints", id, { ...input, editedAt: new Date() }, ownOpen(me)));

export function withdrawPost(me: Reader, id: number) {
  return write(async (w) => {
    const c = await w.lock("complaints", id);
    if (!c || !ownOpen(me)(c)) return false;
    await w.tx.delete(complaints).where(eq(complaints.id, id));
    return true;
  });
}

// Hidden posts take no new Me toos, replies or reports.
const exists = async (id: number) => (await db().select({ id: complaints.id }).from(complaints).where(and(eq(complaints.id, id), isNull(complaints.hiddenAt)))).length === 1;

export async function setMeToo(me: Reader, id: number, on: boolean) {
  const tag = meTooTag(me, id);
  if (!on) await db().delete(meToo).where(and(eq(meToo.complaintId, id), eq(meToo.tag, tag)));
  else if (await exists(id)) await db().insert(meToo).values({ complaintId: id, tag }).onConflictDoNothing();
}

// Admins still read a hidden reply; everyone else gets an empty one, so the answers under it keep their place.
export async function getReplies(id: number, admin = false) {
  const k = await keyring();
  const rows = await db().select().from(replies).where(eq(replies.complaintId, id)).orderBy(asc(replies.createdAt), asc(replies.id));
  const now = new Date();
  const nodes = new Map(rows.map((r) => {
    const plain = r.hiddenAt && !admin ? null : open(k, "replies", r);
    const damaged = !plain && !(r.hiddenAt && !admin);
    return [r.id, { id: r.id, official: r.official && !damaged, hidden: r.hiddenAt !== null, damaged, body: plain?.body ?? "", ago: shortAgo(r.createdAt, now), replies: [] } as ReplyNode];
  }));
  const top: ReplyNode[] = [];
  for (const r of rows) (r.parentId === null ? top : nodes.get(r.parentId)!.replies).push(nodes.get(r.id)!);
  return top;
}

// An admin's reply is always official, and goes in the activity log.
export async function addReply(me: Reader, id: number, parentId: number | null, body: string) {
  if (!(await exists(id))) return false;
  let depth = 0;
  if (parentId !== null) {
    const [parent] = await db().select({ depth: replies.depth }).from(replies).where(and(eq(replies.id, parentId), eq(replies.complaintId, id), isNull(replies.hiddenAt)));
    if (!parent || parent.depth >= MAX_DEPTH) return false;
    depth = parent.depth + 1;
  }
  return write(async (w) => {
    const r = await w.add("replies", { complaintId: id, parentId, depth, authorTag: signAuthor(me), body, official: me.admin });
    if (me.admin) await w.add("auditLog", { adminId: me.id, action: "reply", complaintId: id, replyId: r!.id });
    return true;
  });
}

// False when there is nothing to report: gone, hidden, official or your own. A second report by the same student is ignored.
export async function report(me: Reader, id: number, replyId: number | null, reason: ReportReason, note: string | null) {
  const [target] = replyId === null
    ? await db().select({ author: complaints.authorTag }).from(complaints).where(and(eq(complaints.id, id), isNull(complaints.hiddenAt)))
    : await db().select({ author: replies.authorTag }).from(replies).where(and(eq(replies.id, replyId), eq(replies.complaintId, id), eq(replies.official, false), isNull(replies.hiddenAt)));
  if (!target || wroteIt(me, target.author)) return false;
  await write((w) => w.add("reports", { complaintId: id, replyId, tag: reportTag(me, id, replyId), reason, note }));
  return true;
}

// "Already posted?" while typing a title. Titles are encrypted, so they are compared here.
// ponytail: looks at the newest 1000 posts, keep a word index in memory if there are ever more.
export async function similarPosts(title: string) {
  const k = await keyring();
  const rows = await db().select().from(complaints).where(isNull(complaints.hiddenAt)).orderBy(desc(complaints.createdAt)).limit(1000);
  const posts = rows.flatMap((c) => { const p = open(k, "complaints", c); return p ? [{ id: p.id, title: p.title, status: p.status }] : []; });
  return rankSimilar(title, posts).slice(0, 3);
}

export type Notice = { key: string; post: Post; text: string; excerpt: string | null; at: string; ago: string; unread: boolean };

// Status changes, hiding and official replies on the reader's own complaints, newest first.
export async function getInbox(me: Reader): Promise<Notice[]> {
  const [posts, [{ seen }], k] = await Promise.all([
    listPosts(me, { mine: true, sort: "new", limit: 100 }),
    db().select({ seen: users.inboxSeenAt }).from(users).where(eq(users.id, me.id)),
    keyring(),
  ]);
  const answers = (await db().select().from(replies)
    .where(and(inArray(replies.complaintId, posts.map((p) => p.id)), eq(replies.official, true), isNull(replies.hiddenAt)))).flatMap((r) => open(k, "replies", r) ?? []);
  const now = new Date();
  return posts
    .flatMap((post) => [
      ...post.timeline.filter((e) => e.status !== "submitted").map((e) => ({
        key: `${post.id}-${e.status}-${e.at}`, post, text: `Your complaint on ${boardName(post.board)} is now ${STATUS_LABEL[e.status]}`, excerpt: e.note, at: new Date(e.at),
      })),
      ...answers.filter((a) => a.complaintId === post.id).map((a) => ({
        key: `${post.id}-r${a.id}`, post, text: `Admin team replied to your complaint on ${boardName(post.board)}`, excerpt: a.body, at: a.createdAt,
      })),
      ...(post.hiddenAt ? [{
        key: `${post.id}-hidden`, post, text: `Your complaint on ${boardName(post.board)} was hidden by an admin`, excerpt: post.hiddenReason, at: new Date(post.hiddenAt),
      }] : []),
    ])
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map((n) => ({ ...n, at: n.at.toISOString(), ago: shortAgo(n.at, now), unread: n.at > seen }));
}

export async function markInboxSeen(me: Reader) {
  await db().update(users).set({ inboxSeenAt: new Date() }).where(eq(users.id, me.id));
}
