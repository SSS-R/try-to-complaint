import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import type { Db } from "@/db";
import type { Reader } from "@/auth/author";
import { replies } from "@/db/schema";
import { seed } from "@/db/seed";
import { ME } from "@/mock/data";
import { changeStatus } from "./admin";
import * as c from "./complaints";
import { freshDb, reader } from "./test-db";
import { shortAgo, shortDate } from "./time";
import { parseComplaint, parseId, parseReply } from "./validate";

let make: () => Promise<Db>;
let db: Db;
let me: Reader;
let other: Reader;

beforeAll(async () => { make = await freshDb(); }, 60_000);

beforeEach(async () => {
  db = await make();
  [me, other] = [await reader(ME.username), await reader("sample_reader")];
}, 60_000);

const input = { board: "transport" as const, title: "Bus is late", body: "Every day this week." };
const ids = (ps: c.Post[]) => ps.map((p) => p.id);

describe("feed", () => {
  test("sorts, filters and limits", async () => {
    expect(ids(await c.listPosts(me))).toEqual([1247, 1239, 1214, 1228, 1231, 1220, 1203]);
    expect(ids(await c.listPosts(me, { sort: "new" }))).toEqual([1247, 1239, 1231, 1228, 1220, 1214, 1203]);
    expect(ids(await c.listPosts(me, { sort: "resolved" }))).toEqual([1231]);
    expect(ids(await c.listPosts(me, { board: "safety" }))).toEqual([1220]);
    expect(ids(await c.listPosts(me, { mine: true }))).toEqual([1247, 1239, 1203]);
    expect(ids(await c.listPosts(me, { limit: 2 }))).toEqual([1247, 1239]);
    expect(await c.countPosts("safety")).toBe(1);
  });

  test("search finds text and numbers, and treats % and _ as plain characters", async () => {
    expect(ids(await c.listPosts(me, { q: "WI-FI" }))).toEqual([1239]);
    expect(ids(await c.listPosts(me, { q: "#1203" }))).toEqual([1203]);
    expect(await c.listPosts(me, { q: "%" })).toEqual([]);
    expect(await c.listPosts(me, { q: "_" })).toEqual([]);
    expect(await c.listPosts(me, { q: "'; drop table users; --" })).toEqual([]);
  });

  test("never tells a page who wrote a post", async () => {
    for (const p of [...(await c.listPosts(me)), await c.getPost(other, 1247)]) {
      expect(Object.keys(p!).filter((k) => /author|mine|tag/i.test(k))).toEqual([]);
    }
    expect(JSON.stringify(await c.getReplies(1247))).not.toMatch(/author|user/i);
  });

  test("withholds the text of a post that fails its check", async () => {
    expect(await c.getPost(me, 1228)).toMatchObject({ title: "This complaint failed its integrity check", body: "", stored: { macValid: false } });
    expect(await c.getPost(me, 1247)).toMatchObject({ stored: { macValid: true } });
  });
});

describe("own posts", () => {
  test("a new post gets the next number and its first status", async () => {
    const id = await c.createPost(me, input);
    expect(id).toBe(1251);
    expect(await c.getPost(me, id)).toMatchObject({ ...input, status: "submitted", editable: true, edited: false, meToo: 0, ago: "now", timeline: [{ status: "submitted" }] });
    expect((await c.getPost(other, id))!.editable).toBe(false);
  });

  test("only the author can edit or withdraw, and only while Submitted", async () => {
    expect(await c.updatePost(other, 1247, input)).toBe(false);
    expect(await c.withdrawPost(other, 1247)).toBe(false);
    expect(await c.updatePost(me, 1239, input)).toBe(false); // under review
    expect(await c.withdrawPost(me, 1239)).toBe(false);
    expect((await c.getPost(me, 1247))!.title).toMatch(/^Lift queue/);

    expect(await c.updatePost(me, 1247, input)).toBe(true);
    expect(await c.getPost(me, 1247)).toMatchObject({ ...input, edited: true });
    expect(await c.withdrawPost(me, 1247)).toBe(true);
    expect(await c.getPost(me, 1247)).toBeNull();
    expect(await db.select().from(replies).where(eq(replies.complaintId, 1247))).toEqual([]);
  });
});

test("Me too counts once per student and can be undone", async () => {
  await c.setMeToo(me, 1214, true);
  await c.setMeToo(me, 1214, true);
  expect(await c.getPost(me, 1214)).toMatchObject({ meToo: 64, meTooOn: true });
  expect(await c.getPost(other, 1214)).toMatchObject({ meToo: 65, meTooOn: false });
  await c.setMeToo(me, 1214, false);
  expect(await c.getPost(other, 1214)).toMatchObject({ meToo: 64 });
  await c.setMeToo(me, 999999, true); // no such post: ignored, no crash
});

test("replies nest, stay on their own post and stop at the deepest level", async () => {
  expect(await c.addReply(me, 1214, null, "one")).toBe(true);
  let node = (await c.getReplies(1214))[0];
  expect(await c.addReply(me, 1247, node.id, "wrong post")).toBe(false);
  expect(await c.addReply(me, 999999, null, "no post")).toBe(false);
  for (let d = 1; d <= c.MAX_DEPTH; d++) {
    expect(await c.addReply(other, 1214, node.id, `level ${d}`)).toBe(true);
    let n = (await c.getReplies(1214))[0];
    while (n.replies.length) n = n.replies[0];
    node = n;
  }
  expect(await c.addReply(me, 1214, node.id, "too deep")).toBe(false);
  expect((await c.getPost(me, 1214))!.replyCount).toBe(c.MAX_DEPTH + 1);
});

test("the inbox shows only my own updates and remembers what I saw", async () => {
  const mine = await c.getInbox(me);
  expect(mine.map((n) => n.post.id)).toEqual([1239, 1239, 1203, 1203, 1203]);
  expect(mine.filter((n) => n.unread)).toHaveLength(2);
  expect(await c.getInbox(other)).toEqual([]);
  await c.markInboxSeen(me);
  expect((await c.getInbox(me)).some((n) => n.unread)).toBe(false);
  await new Promise((r) => setTimeout(r, 5));
  await changeStatus((await reader("sample_admin")).id, 1247, "submitted", "review", null);
  expect((await c.getInbox(me)).filter((n) => n.unread).map((n) => n.post.id)).toEqual([1247]);
});

test("the sample data loads only once", async () => {
  expect(await seed()).toBe(false);
});

test("input checks", () => {
  expect(parseComplaint({ board: "nope", title: " ", body: undefined })).toMatchObject({ input: null, errors: { board: expect.any(String), title: expect.any(String), body: expect.any(String) } });
  expect(parseComplaint({ board: "safety", title: " a\n b ", body: "x\r\ny\0" }).input).toEqual({ board: "safety", title: "a b", body: "x\ny" });
  expect(parseComplaint({ board: "safety", title: "a".repeat(121), body: "b".repeat(4001) }).input).toBeNull();
  expect(parseReply("  ").error).toBeTruthy();
  expect(parseReply("a".repeat(2001)).error).toBeTruthy();
  expect(parseReply("হ্যাঁ")).toEqual({ body: "হ্যাঁ", error: undefined });
  expect(["12", 12, "0", "-1", "1.5", "1e3", "99999999999", "2147483648", null, {}, "c12"].map(parseId)).toEqual([12, 12, null, null, null, null, null, null, null, null, null]);
});

test("times", () => {
  const now = new Date("2026-12-24T12:00:00Z");
  expect(["2026-12-24T12:00:00Z", "2026-12-24T11:46:00Z", "2026-12-23T22:00:00Z", "2026-12-22T11:00:00Z", "2026-12-01T00:00:00Z", "2026-10-01T00:00:00Z"].map((t) => shortAgo(t, now))).toEqual(["now", "14m", "14h", "2d", "3w", "2mo"]);
  expect(shortDate("2026-12-23T18:30:00Z")).toBe("24 Dec"); // already the 24th in Dhaka
});
