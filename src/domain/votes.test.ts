import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { motions, sessions, users, votes } from "@/db/schema";
import { write } from "@/db/sealed";
import { ME } from "@/mock/data";
import * as a from "./admin";
import { freshDb, reader } from "./test-db";
import * as v from "./votes";

const DAY = 86_400_000;
const old = new Date(Date.now() - 4 * DAY);
let db: Db;
let me: number, boss: number, second: number, third: number;
let make: () => Promise<Db>;
beforeAll(async () => { make = await freshDb(); }, 60_000);
beforeEach(async () => {
  db = await make();
  [me, boss, second, third] = [(await reader(ME.username)).id, (await reader("sample_admin")).id, (await reader("sample_writer")).id, (await reader("sample_reader")).id];
  await set(me, { createdAt: old });
}, 60_000);

const set = (id: number, values: Partial<typeof users.$inferInsert>) => write((w) => w.change("users", id, values));
const promote = (...ids: number[]) => Promise.all(ids.map((id) => set(id, { role: "admin", createdAt: old })));
const role = async (id: number) => (await db.select().from(users).where(eq(users.id, id)))[0].role;
const open = async () => (await v.getOpenVotes(boss))[0];

describe("making an admin", () => {
  test("takes the person's own yes, then a yes from every admin", async () => {
    await promote(second, third);
    expect(await v.suggest(boss, me, "add")).toBeNull();
    expect(await v.castVote(second, (await open()).id, true)).toMatch(/accepted/);
    expect(await v.getOffer(me)).toMatchObject({ accepted: false });
    expect(await v.answerOffer(me, true)).toBeNull();
    expect(await open()).toMatchObject({ yes: ["sample_admin"], waiting: ["sample_writer", "sample_reader"], mine: "yes" });
    expect(await v.castVote(second, (await open()).id, true)).toBeNull();
    expect(await role(me)).toBe("student");
    await db.insert(sessions).values({ tokenHash: "x", userId: me, stage: "full", authorSecret: "x" });
    expect(await v.castVote(third, (await open()).id, true)).toBeNull();
    expect(await role(me)).toBe("admin");
    expect(await db.select().from(sessions).where(eq(sessions.userId, me))).toEqual([]); // old student sessions are over
    expect(await open()).toBeUndefined();
    expect((await a.getLog())[0]).toMatchObject({ action: "role", admin: "sample_admin", user: ME.username, detail: "Student to Admin. 3 of 3 said yes." });
  });

  test("one no ends it, and so does the person declining", async () => {
    await promote(second);
    await v.suggest(boss, me, "add");
    await v.answerOffer(me, true);
    const { id } = await open();
    expect(await v.castVote(second, id, false)).toBeNull();
    expect(await v.castVote(second, id, true)).toMatch(/closed/);
    expect(await role(me)).toBe("student");
    await v.suggest(boss, me, "add");
    expect(await v.answerOffer(me, false)).toBeNull();
    expect(await v.getOffer(me)).toBeNull();
    expect(await v.answerOffer(me, true)).toMatch(/closed/);
  });

  test("a yes can turn into a no", async () => {
    await promote(second);
    await v.suggest(boss, me, "add");
    await v.answerOffer(me, true);
    expect(await v.castVote(boss, (await open()).id, false)).toBeNull();
    expect(await open()).toBeUndefined();
  });

  test("is refused for new, unfinished and disabled accounts, and for a second vote", async () => {
    expect(await v.suggest(boss, third, "add")).toMatch(/Too new/); // made just now
    await set(third, { createdAt: new Date(Date.now() - v.MIN_AGE + 60_000) });
    expect(await v.suggest(boss, third, "add")).toMatch(/Too new/);
    await set(third, { createdAt: new Date(Date.now() - v.MIN_AGE - 1000), totpAt: null });
    expect(await v.suggest(boss, third, "add")).toMatch(/authenticator/);
    await a.setDisabled(boss, third, true);
    expect(await v.suggest(boss, third, "add")).toMatch(/can't be suggested/);
    expect(await v.suggest(boss, boss, "add")).toMatch(/closed/);
    expect(await v.suggest(me, second, "add")).toMatch(/closed/); // not an admin
    expect(await v.suggest(boss, me, "add")).toBeNull();
    expect(await v.suggest(boss, me, "add")).toMatch(/already/);
  });

  test("is checked again at the end: disabled meanwhile means no", async () => {
    await v.suggest(boss, me, "add");
    await a.setDisabled(boss, me, true);
    await v.answerOffer(me, true);
    expect(await role(me)).toBe("student");
    expect(await open()).toBeUndefined();
  });

  test("closes after 7 days", async () => {
    await v.suggest(boss, me, "add");
    await write(async (w) => w.change("motions", (await w.tx.select().from(motions))[0].id, { closesAt: new Date(Date.now() - 1) }));
    expect(await open()).toBeUndefined();
    expect(await v.answerOffer(me, true)).toMatch(/closed/);
    expect(await v.suggest(boss, me, "add")).toBeNull();
  });

  test("an admin who joins during a vote has to agree as well", async () => {
    await promote(second);
    await v.suggest(boss, me, "add");
    await v.answerOffer(me, true);
    await promote(third);
    await v.castVote(second, (await open()).id, true);
    expect(await role(me)).toBe("student");
    expect(await open()).toMatchObject({ waiting: ["sample_reader"] });
  });

  test("two last votes at the same moment still make one admin", async () => {
    await promote(second, third);
    await v.suggest(boss, me, "add");
    await v.answerOffer(me, true);
    const { id } = await open();
    expect(await Promise.all([v.castVote(second, id, true), v.castVote(third, id, true)])).toEqual([null, null]);
    expect(await role(me)).toBe("admin");
  });
});

describe("removing an admin", () => {
  test("takes everyone but them, and at least two", async () => {
    await promote(second);
    expect(await v.suggest(boss, second, "remove")).toMatch(/at least two/);
    await promote(third);
    expect(await v.suggest(boss, second, "remove")).toBeNull();
    const { id } = await open();
    expect((await v.getOpenVotes(second))[0].mine).toBe("self");
    expect(await v.castVote(second, id, false)).toMatch(/closed/);
    expect(await v.castVote(third, id, true)).toBeNull();
    expect(await role(second)).toBe("student");
    expect(await v.suggest(second, me, "add")).toMatch(/closed/);
  });

  test("never by disabling, and enabling an old disabled admin gives back a student", async () => {
    await promote(second);
    expect(await a.setDisabled(boss, second, true)).toBe(false);
    await set(second, { disabledAt: new Date() });
    expect(await a.setDisabled(boss, second, false)).toBe(true);
    expect(await role(second)).toBe("student");
  });

  test("frees a vote that was only waiting for them", async () => {
    await promote(second, third);
    await v.suggest(boss, me, "add");
    await v.answerOffer(me, true);
    await v.castVote(second, (await open()).id, true); // third never answers
    await v.suggest(boss, third, "remove");
    await v.castVote(second, (await v.getOpenVotes(boss)).find((x) => x.kind === "remove")!.id, true);
    expect([await role(third), await role(me)]).toEqual(["student", "admin"]);
  });
});

test("a vote or role written straight into the database doesn't count", async () => {
  await promote(second);
  await v.suggest(boss, me, "add");
  await v.answerOffer(me, true);
  const { id } = await open();
  await db.insert(votes).values({ motionId: id, adminId: second, yes: true, mac: (await db.select().from(votes))[0].mac });
  await db.update(users).set({ role: "admin" }).where(eq(users.id, third));
  expect((await open()).waiting).toEqual(["sample_writer", "an account that failed its integrity check"]);
  expect(await v.suggest(third, me, "add")).toMatch(/closed/);
  await db.update(motions).set({ kind: "remove" }).where(inArray(motions.id, [id]));
  expect(await open()).toBeUndefined();
});

test("damaging the other admins' rows stops the vote instead of shrinking it", async () => {
  await promote(second, third);
  await v.suggest(boss, me, "add");
  const [good] = await db.select().from(users).where(eq(users.id, second));
  // One keeps its role, one is turned into a student by hand: both have to hold things up.
  await db.update(users).set({ mac: "x" }).where(eq(users.id, second));
  expect(await v.answerOffer(me, true)).toMatch(/on hold/);
  await db.update(users).set({ mac: good.mac, role: "student" }).where(eq(users.id, second));
  expect(await v.answerOffer(me, true)).toMatch(/on hold/);
  expect(await v.suggest(boss, third, "remove")).toMatch(/on hold/);
  await db.update(users).set({ role: "admin" }).where(eq(users.id, second)); // repaired
  expect(await v.answerOffer(me, true)).toBeNull();
  await db.update(users).set({ mac: "x" }).where(eq(users.id, second));
  expect(await v.castVote(third, (await open()).id, true)).toMatch(/on hold/);
  expect(await role(me)).toBe("student");
  expect(await v.castVote(third, (await open()).id, false)).toBeNull(); // saying no still works
  expect(await open()).toBeUndefined();
});
