import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import type { Reader } from "@/auth/author";
import { auditLog, complaints, keys, replies, reports } from "@/db/schema";
import { open } from "@/db/sealed";
import { keyring } from "@/kms/keys";
import { ME } from "@/mock/data";
import { freshDb, reader } from "./test-db";
import * as a from "./admin";
import * as c from "./complaints";
import { pausedUntil, pauseEnd } from "./pause";
import { rankSimilar } from "./similar";
import { parseNote, parseReason, parseStatus } from "./validate";

let db: Db;
let me: Reader, other: Reader, third: Reader, boss: Reader, admin: number;
let make: () => Promise<Db>;
beforeAll(async () => { make = await freshDb(); }, 60_000);
beforeEach(async () => {
  db = await make();
  [me, other, third, boss] = [await reader(ME.username), await reader("sample_reader"), await reader("sample_writer"), await reader("sample_admin")];
  admin = boss.id;
}, 60_000);

const log = async () => { const k = await keyring(); return (await db.select().from(auditLog)).map((l) => [l.action, l.adminId, l.complaintId, open(k, "auditLog", l)!.detail]); };
const post = (complaintId: number) => ({ complaintId, replyId: null });

test("queue shows open complaints, most Me too first", async () => {
  expect((await a.getQueue()).map((r) => r.id)).toEqual([1247, 1239, 1214, 1228, 1220]);
  expect((await a.getQueue({ status: "rejected" })).map((r) => r.id)).toEqual([1203]);
  expect((await a.getQueue({ board: "safety" })).map((r) => r.id)).toEqual([1220]);
});

test("changing a status adds history, reaches the author's inbox and is logged", async () => {
  expect(await a.changeStatus(admin, 1247, "submitted", "review", "Asked the building team.")).toBe(true);
  expect(await c.getPost(me, 1247)).toMatchObject({ status: "review", editable: false, timeline: [{ status: "submitted" }, { status: "review", note: "Asked the building team." }] });
  expect((await c.getInbox(me))[0]).toMatchObject({ unread: true, excerpt: "Asked the building team." });
  expect(await log()).toEqual([["status", admin, 1247, "Submitted to Under review"]]);
});

test("a stale, repeated or backwards status change does nothing", async () => {
  expect(await a.changeStatus(admin, 1239, "submitted", "resolved", null)).toBe(false); // it is under review
  expect(await a.changeStatus(admin, 1239, "review", "review", null)).toBe(false);
  expect(await a.changeStatus(admin, 1239, "review", "submitted", null)).toBe(false);
  expect(await log()).toEqual([]);
});

test("admin replies are marked, logged, and can name the office they come from", async () => {
  expect(await c.addReply(boss, 1214, null, "We are on it.")).toBe(true);
  expect(await c.addReply(boss, 1214, null, "Buses leave later from Sunday.", "transport")).toBe(true);
  expect(await c.addReply(other, 1214, null, "I am the office", "transport")).toBe(true);
  expect(await c.getReplies(1214)).toMatchObject([
    { official: true, source: null, body: "We are on it." }, { official: true, source: "transport" }, { official: false, source: null },
  ]);
  expect(await log()).toEqual([["reply", admin, 1214, null], ["reply", admin, 1214, null]]);
  // Naming or removing an office in the database shows as tampering, also on replies signed before the column existed.
  const [plain, passedOn] = await c.getReplies(1214);
  await db.update(replies).set({ source: "safety" }).where(eq(replies.id, plain.id));
  await db.update(replies).set({ source: null }).where(eq(replies.id, passedOn.id));
  expect((await c.getReplies(1214)).slice(0, 2)).toMatchObject([{ damaged: true, source: null, official: false }, { damaged: true, official: false }]);
});

describe("reports", () => {
  test("one per student, never your own, never an official reply", async () => {
    expect(await c.report(other, 1247, null, "names", null)).toBe(true);
    expect(await c.report(other, 1247, null, "spam", "again")).toBe(true);
    expect(await c.report(third, 1247, null, "names", "Names a guard")).toBe(true);
    expect(await c.report(me, 1247, null, "spam", null)).toBe(false);
    expect(await c.report(other, 99999, null, "spam", null)).toBe(false);
    const official = (await c.getReplies(1239)).find((r) => r.official)!;
    expect(await c.report(other, 1239, official.id, "spam", null)).toBe(false);
    const list = await a.getReports();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ complaintId: 1247, replyId: null, total: 2, reasons: { names: 2 }, notes: ["Names a guard"] });
    expect(JSON.stringify(list)).not.toMatch(/reporter|author|tag/i);
    expect(await a.countOpenReports()).toBe(1);
  });

  test("dismissing closes them and the same student cannot reopen them", async () => {
    await c.report(other, 1247, null, "spam", null);
    expect(await a.dismissReports(admin, post(1247))).toBe(true);
    expect(await a.dismissReports(admin, post(1247))).toBe(false);
    await c.report(other, 1247, null, "spam", null);
    expect(await a.countOpenReports()).toBe(0);
    expect((await c.getPost(other, 1247))!.hidden).toBe(false);
  });
});

describe("hiding", () => {
  test("a hidden post is gone for students, stays for its author and admins, and can come back", async () => {
    await c.report(other, 1247, null, "names", null);
    expect(await a.hide(admin, post(1247), "It names a person.")).toBe(true);
    expect(await c.getPost(other, 1247)).toBeNull();
    expect((await c.listPosts(other)).map((p) => p.id)).not.toContain(1247);
    expect(await c.countPosts("facilities")).toBe(0);
    expect(await c.addReply(other, 1247, null, "hi")).toBe(false);
    await c.setMeToo(third, 1247, true);
    expect(await c.getPost(me, 1247)).toMatchObject({ hidden: true, hiddenReason: "It names a person.", editable: false });
    expect(await c.updatePost(me, 1247, { board: "safety", title: "x", body: "y" })).toBe(false);
    expect(await c.withdrawPost(me, 1247)).toBe(false);
    expect((await c.getInbox(me))[0]).toMatchObject({ text: expect.stringContaining("hidden by an admin"), unread: true });
    expect(await c.getPost(boss, 1247)).toMatchObject({ hidden: true });
    expect((await db.select().from(reports))[0].outcome).toBe("hidden");
    expect((await a.getHidden()).map((h) => h.complaintId)).toEqual([1247]);

    expect(await a.restore(admin, post(1247))).toBe(true);
    expect(await c.getPost(other, 1247)).toMatchObject({ hidden: false, hiddenReason: null, meToo: 142 });
    expect((await log()).map((l) => l[0])).toEqual(["hide", "restore"]);
  });

  test("a hidden reply keeps its place but not its text", async () => {
    const parent = (await c.getReplies(1247)).find((r) => r.replies.length)!;
    const t = { complaintId: 1247, replyId: parent.id };
    expect(await a.hide(admin, { ...t, complaintId: 1239 }, null)).toBe(false); // wrong post
    expect(await a.hide(admin, t, null)).toBe(true);
    const seen = (await c.getReplies(1247)).find((r) => r.id === parent.id)!;
    expect(seen).toMatchObject({ hidden: true, body: "" });
    expect(seen.replies).toHaveLength(1);
    expect((await c.getReplies(1247, true)).find((r) => r.id === parent.id)!.body).not.toBe("");
    expect(await c.addReply(other, 1247, parent.id, "answer")).toBe(false);
    expect(await a.restore(admin, t)).toBe(true);
  });
});

describe("pause", () => {
  const input = { board: "safety" as const, title: "A test post", body: "Text" }, days = (n: number) => new Date(n * 864e5);
  test("three hidden posts or replies pause their writer only, and a restore ends it", async () => {
    const [one, two] = [await c.createPost(other, input), await c.createPost(other, input)];
    await c.addReply(other, 1214, null, "rude");
    const reply = { complaintId: 1214, replyId: (await c.getReplies(1214)).at(-1)!.id };
    await a.hide(admin, post(one), null);
    await a.hide(admin, post(two), null);
    expect(await pausedUntil(other)).toBeNull();
    await a.hide(admin, reply, null);
    expect(Math.round((Number(await pausedUntil(other)) - Date.now()) / 36e5)).toBe(7 * 24);
    expect([await pausedUntil(me), await pausedUntil(third), await pausedUntil(boss)]).toEqual([null, null, null]);
    await a.restore(admin, reply);
    expect(await pausedUntil(other)).toBeNull();
    // Hiding a post straight in the database breaks its seal, so it can't be used to silence someone.
    await db.update(replies).set({ hiddenAt: new Date() }).where(eq(replies.id, reply.replyId));
    expect(await pausedUntil(other)).toBeNull();
  });
  test("three within 30 days, for 7 days from the last one", () => {
    expect(pauseEnd([days(0), days(10), days(30)], days(31))).toEqual(days(37));
    expect(pauseEnd([days(30), days(0), days(10)], days(37))).toBeNull(); // over
    expect(pauseEnd([days(0), days(10), days(31)], days(32))).toBeNull(); // too far apart
    expect(pauseEnd([days(0), days(1), days(2), days(8)], days(9))).toEqual(days(15)); // a fourth one starts it again
    expect(pauseEnd([days(0), days(1), days(2), days(40)], days(41))).toBeNull(); // the old three are long over
    expect(pauseEnd([], days(1))).toBeNull();
  });
  test("withdrawing a complaint can't wipe the writer's own hidden reply", async () => {
    const id = await c.createPost(other, input);
    await c.addReply(other, id, null, "rude");
    await a.hide(admin, { complaintId: id, replyId: (await c.getReplies(id))[0].id }, null);
    expect(await c.withdrawPost(other, id)).toBe(false);
    expect(await c.withdrawPost(third, id)).toBe(false);
    expect(await c.withdrawPost(other, await c.createPost(other, input))).toBe(true);
  });
});

test("students can be disabled, admins can't, and no posts are shown", async () => {
  expect(await a.setDisabled(admin, admin, true)).toBe(false);
  expect(await a.setDisabled(admin, other.id, true)).toBe(true);
  expect(await a.setDisabled(admin, other.id, true)).toBe(false);
  const [u] = await a.getUsers({ q: "READER" });
  expect(u).toEqual({ id: other.id, username: "sample_reader", role: "student", joined: expect.any(String), disabled: true, blocker: expect.any(String) });
  expect((await a.getUsers({ q: "%" }))).toEqual([]);
  expect((await a.getUsers({ limit: 5 })).slice(0, 2).map((x) => x.role)).toEqual(["admin", "student"]);
  expect(await a.setDisabled(admin, other.id, false)).toBe(true);
  const lines = await a.getLog();
  expect(lines.map((l) => [l.action, l.admin, l.user, l.detail])).toEqual([["enable", "sample_admin", "sample_reader", null], ["disable", "sample_admin", "sample_reader", null]]);
  expect(await a.getLog(lines[1].id)).toEqual([]);
});

describe("keys", () => {
  test("rotating moves every readable row to the new key and keeps the text", async () => {
    const row = async () => (await db.select().from(complaints).where(eq(complaints.id, 1247)))[0];
    const before = await c.getPost(me, 1247), old = await row();
    expect(await a.rotate(admin, "content")).toMatchObject({ stuck: 1 }); // #1228 was tampered with, so it is never re-encrypted
    const after = await c.getPost(me, 1247);
    expect(after).toMatchObject({ title: before!.title, body: before!.body, damaged: false });
    expect(old.body).toMatch(/^v1\./);
    expect((await row()).body).toMatch(/^v2\./);
    const content = (await a.getKeys()).find((k) => k.purpose === "content")!;
    expect(content.waiting).toBe(1);
    expect(content.versions.map((v) => [v.version, v.status])).toEqual([[2, "active"], [1, "retiring"]]); // still needed, so not retired
    expect((await log()).at(-1)).toEqual(["rotate", admin, null, "content key, version 2"]);
  });

  test("details and seal keys rotate too, people can still be found, lookup never rotates", async () => {
    expect(await a.rotate(admin, "details")).toEqual({ moved: 4, stuck: 0 });
    expect((await a.rotate(admin, "seal"))!.stuck).toBe(1);
    const all = await a.getKeys();
    expect(all.find((k) => k.purpose === "details")!.versions.map((v) => v.status)).toEqual(["active", "retired"]);
    expect((await reader(ME.username)).id).toBe(me.id);
    expect((await c.listPosts(me, { mine: true })).map((p) => p.id)).toEqual([1247, 1239, 1203]);
    expect(await a.rotate(admin, "lookup")).toBeNull();
    expect((await db.select().from(keys)).filter((k) => k.purpose === "lookup")).toHaveLength(1);
  });
});

test("similar titles", async () => {
  expect((await c.similarPosts("lift queues in the morning")).map((p) => p.id)).toEqual([1247]);
  expect(await c.similarPosts("lift")).toEqual([]);
  expect(await c.similarPosts("the and for")).toEqual([]);
  expect(rankSimilar("ক্যান্টিনে লাইন অনেক", [{ title: "ক্যান্টিনে লম্বা লাইন" }, { title: "বাস দেরি" }])).toEqual([{ title: "ক্যান্টিনে লম্বা লাইন" }]);
});

test("admin input checks", () => {
  expect([parseReason("names"), parseReason("x"), parseStatus("review"), parseStatus(null)]).toEqual(["names", null, "review", null]);
  expect(parseNote("  ")).toEqual({ note: null, error: undefined });
  expect(parseNote("a".repeat(501)).error).toBeTruthy();
});
