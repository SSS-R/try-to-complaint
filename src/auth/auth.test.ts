import { and, eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { b64, unb64, utf8 } from "@/crypto/bytes";
import { random } from "@/crypto/drbg";
import { sha256 } from "@/crypto/sha256";
import { stepAt, totp } from "@/crypto/totp";
import type { Db } from "@/db";
import { complaints, keys, recoveryCodes, replies, sessions, statusEvents, throttle, users } from "@/db/schema";
import { SAMPLE_PASSWORD, SAMPLE_TOTP } from "@/db/seed";
import { changeStatus, setDisabled } from "@/domain/admin";
import { getPost, listPosts, setMeToo } from "@/domain/complaints";
import { freshDb, reader } from "@/domain/test-db";
import { passwordProblem } from "@/domain/validate";
import { forgetKeys, keyring } from "@/kms/keys";
import { ME } from "@/mock/data";
import * as a from "./accounts";
import { authorKey, lockAuthor, newAuthorSecret, wroteIt } from "./author";
import { IDLE } from "./idle";
import { countOthers, endAll, endSession, readSession, startSession, LONGEST } from "./sessions";

const start = async (...of: Parameters<typeof startSession>) => (await startSession(...of))!;

let db: Db;
let make: () => Promise<Db>;
beforeAll(async () => { make = await freshDb(); }, 60_000);
beforeEach(async () => { db = await make(); }, 60_000);

const NEW = { username: "Rahim_01", email: "rahim@g.bracu.ac.bd", phone: "01712345678", department: "Civil Engineering", password: "correct horse", iterations: 10 };
const signUp = async (more: Partial<a.NewAccount> = {}) => { const r = await a.createAccount({ ...NEW, ...more }); if ("taken" in r) throw new Error("taken"); return r; };
const make1 = async () => { const r = await signUp(); expect(await a.confirmEmail(await user(r.id))).toBe(true); return r; };
const code = (secret: Uint8Array, at = Date.now()) => totp(secret, stepAt(at));
const user = async (id: number) => (await a.getUser(id))!;

describe("accounts", () => {
  test("nothing about a person is readable in the table", async () => {
    const { id } = await make1();
    const [row] = await db.select().from(users).where(eq(users.id, id));
    // Ciphertext is random letters, so a short word like "EEE" turns up in it by chance. It never holds a space.
    expect(JSON.stringify(row)).not.toMatch(/rahim|01712345678|civil eng|correct/i);
    expect(await user(id)).toMatchObject({ username: "Rahim_01", email: NEW.email, phone: NEW.phone, department: NEW.department, role: "student" });
  });

  test("usernames and emails are unique whatever the capitals", async () => {
    await make1();
    expect(await a.createAccount({ ...NEW, username: "RAHIM_01", email: "x@g.bracu.ac.bd" })).toEqual({ taken: "username" });
    expect(await a.createAccount({ ...NEW, username: "other", email: "RAHIM@g.bracu.ac.bd" })).toEqual({ taken: "email" });
  });

  test("the password must match, and two people with one password store different hashes", async () => {
    const { id } = await make1();
    expect((await a.checkPassword("rahim_01", NEW.password))!.user.id).toBe(id);
    expect(await a.checkPassword("rahim_01", "Correct horse")).toBeNull();
    expect(await a.checkPassword("nobody", NEW.password)).toBeNull();
    const stored = (await db.select().from(users)).map((u) => u.password);
    expect(new Set(stored).size).toBe(stored.length);
  });

  test("changing the password keeps the person's own posts theirs and ends other sessions", async () => {
    const { user: u, author } = (await a.checkPassword(ME.username, SAMPLE_PASSWORD))!;
    const here = (await readSession(await start(u.id, "full", author)))!, there = await start(u.id, "full", author);
    expect(await countOthers(u.id, here.id)).toBe(1);
    const app = code(SAMPLE_TOTP, Date.now());
    expect(await a.changePassword(u, "wrong", app, "a new password", here.id, 10)).toBe("current");
    expect(await a.changePassword(u, SAMPLE_PASSWORD, "000000x", "a new password", here.id, 10)).toBe("code");
    expect((await a.checkPassword(ME.username, SAMPLE_PASSWORD))).not.toBeNull(); // nothing has changed yet
    expect(await a.changePassword(u, SAMPLE_PASSWORD, app, "a new password", here.id, 10)).toBeNull(); // the wrong password didn't use the code up
    expect(await a.changePassword((await a.checkPassword(ME.username, "a new password"))!.user, "a new password", app, "a third one", here.id, 10)).toBe("code"); // works once
    expect(await readSession(there)).toBeNull();
    expect(await countOthers(u.id, here.id)).toBe(0);
    expect(await a.checkPassword(ME.username, SAMPLE_PASSWORD)).toBeNull();
    const again = (await a.checkPassword(ME.username, "a new password"))!;
    expect((await listPosts({ id: u.id, admin: false, author: authorKey(again.author) }, { mine: true })).map((p) => p.id)).toEqual([1247, 1239, 1203]);
  });

  test("details can change, but not to someone else's name", async () => {
    const { id } = await make1();
    expect(await a.updateDetails(id, { ...NEW, username: ME.username })).toBe("username");
    expect(await a.updateDetails(id, { ...NEW, email: ME.email })).toBe("email");
    expect(await a.updateDetails(id, { ...NEW, username: "karim", phone: "01812345678" })).toBeNull();
    expect((await a.checkPassword("KARIM", NEW.password))!.user).toMatchObject({ username: "karim", phone: "01812345678" });
    expect(await a.checkPassword("rahim_01", NEW.password)).toBeNull();
  });
});

describe("second step", () => {
  test("a code works once, and an older one never after it", async () => {
    const { user: u } = (await a.checkPassword(ME.username, SAMPLE_PASSWORD))!;
    const now = Date.now();
    expect(await a.checkCode(u, "000000x", now)).toBe(false);
    expect(await a.checkCode(u, code(utf8("some other secret!!!"), now), now)).toBe(false);
    expect(await a.checkCode(u, code(SAMPLE_TOTP, now), now)).toBe(true);
    expect(await a.checkCode(u, code(SAMPLE_TOTP, now), now)).toBe(false);
    expect(await a.checkCode(u, code(SAMPLE_TOTP, now - 30_000), now)).toBe(false);
    expect(await a.checkCode(u, code(SAMPLE_TOTP, now + 30_000), now)).toBe(true);
  });

  test("recovery codes: ten, only after setup, each once, not readable in the table", async () => {
    const { id } = await make1();
    const codes = (await a.finishSetup(id))!;
    expect(codes).toHaveLength(10);
    expect(await a.finishSetup(id)).toBeNull(); // no second set by replaying the request
    expect(JSON.stringify(await db.select().from(recoveryCodes))).not.toContain(codes[0].replace("-", ""));
    const u = await user(id);
    expect(await a.checkCode(u, codes[0].toLowerCase())).toBe(true);
    expect(await a.checkCode(u, codes[0])).toBe(false);
    expect(await a.recoveryLeft(id)).toBe(9);
    expect(await a.checkCode(await user((await reader(ME.username)).id), codes[1])).toBe(false); // someone else's
  });
});

describe("sessions", () => {
  test("open, expire, end", async () => {
    const { id, author } = await make1();
    const token = await start(id, "full", author);
    expect(await readSession(token)).toMatchObject({ stage: "full", user: { id }, author });
    expect(JSON.stringify(await db.select().from(sessions))).not.toContain(token);
    expect(await readSession(token.replace(/^./, (x) => (x === "A" ? "B" : "A")))).toBeNull();
    expect(await readSession("")).toBeNull();
    expect(await readSession(token, Date.now() + IDLE - 1000)).not.toBeNull(); // which also counts as being active
    expect(await readSession(token, Date.now() + 2 * IDLE - 2000)).not.toBeNull();
    expect(await readSession(token, Date.now() + 3 * IDLE + 6000)).toBeNull();
    await db.update(sessions).set({ seenAt: new Date(Date.now() + LONGEST) }); // busy all day, so only the age can end it
    expect(await readSession(token, Date.now() + LONGEST - 1000)).not.toBeNull();
    expect(await readSession(token, Date.now() + LONGEST + 1000)).toBeNull();
    const second = await start(id, "full", author);
    await endSession(second);
    expect(await readSession(second)).toBeNull();
  });

  test("a step up replaces the old token, and a half sign-in lasts ten minutes", async () => {
    const { id, author } = await make1();
    const half = await start(id, "code", author);
    const s = (await readSession(half))!;
    expect(await readSession(half, Date.now() + 9 * 60_000)).not.toBeNull(); // the idle minute is only for people who are signed in
    expect(await readSession(half, Date.now() + 11 * 60_000)).toBeNull();
    const full = await start(id, "full", s.author, s.id);
    expect(await readSession(half)).toBeNull();
    expect((await readSession(full))!.stage).toBe("full");
  });
});

describe("a sign-in that is halfway", () => {
  test("isn't cleared away when someone else signs in a few minutes later, but an idle session is", async () => {
    const { id, author } = await make1();
    const half = await start(id, "setup", author), idle = await start(id, "full", author), here = await start(id, "full", author);
    const mine = (await readSession(here))!;
    expect(await countOthers(id, mine.id)).toBe(1);
    await db.update(sessions).set({ seenAt: new Date(Date.now() - 5 * 60_000) });
    expect(await countOthers(id, mine.id)).toBe(0);
    await start(id, "full", author);
    expect(await readSession(half)).not.toBeNull();
    expect(await db.select().from(sessions)).toHaveLength(2); // the half one and the new one
    expect(await readSession(idle)).toBeNull();
  });

  test("can't finish after signing out everywhere", async () => {
    const { id, author } = await make1();
    const s = (await readSession(await start(id, "code", author)))!;
    await endAll(id);
    expect(await startSession(id, "full", s.author, s.id)).toBeNull();
    expect(await db.select().from(sessions)).toEqual([]);
  });

  test("can't start with a password that was changed meanwhile, or on a disabled account", async () => {
    const { id } = await make1(), [recovery] = (await a.finishSetup(id))!;
    const { user: u, author } = (await a.checkPassword(NEW.username, NEW.password))!;
    const here = (await readSession(await start(id, "full", author)))!;
    expect(await a.changePassword(u, NEW.password, recovery, "another long password", here.id, 10)).toBeNull();
    expect(await startSession(id, "code", author, undefined, u.password)).toBeNull();
    const again = (await a.checkPassword(NEW.username, "another long password"))!;
    expect(await startSession(id, "code", again.author, undefined, again.user.password)).not.toBeNull();
    await setDisabled((await reader("sample_admin")).id, id, true);
    expect(await startSession(id, "code", again.author)).toBeNull();
  });
});

test("disabling an account cuts off open sessions and new sign-ins", async () => {
  const { id, author } = await make1();
  const token = await start(id, "full", author);
  await setDisabled((await reader("sample_admin")).id, id, true);
  expect(await readSession(token)).toBeNull();
  expect(await a.checkPassword(NEW.username, NEW.password)).toBeNull();
});

test("throttle: stops after the limit, then opens again", async () => {
  expect([await a.allow("x", 2, 15), await a.allow("x", 2, 15), await a.allow("x", 2, 15), await a.allow("y", 2, 15)]).toEqual([true, true, false, true]);
  await db.update(throttle).set({ until: new Date(Date.now() - 1000) });
  expect(await a.allow("x", 2, 15)).toBe(true);
  for (let i = 0; i < 3; i++) await a.allow("x", 2, 15);
  await a.clearTries("x");
  expect(await a.allow("x", 2, 15)).toBe(true);
});

// Someone who can write to the database but does not have the keys.
describe("an attacker with the database", () => {
  test("cannot take over someone's session, skip the code, or make a session up", async () => {
    const { id, author } = await make1(), boss = (await reader("sample_admin")).id;
    const [mine] = [await start(id, "full", author)], [row] = await db.select().from(sessions);
    await db.update(sessions).set({ userId: boss });
    expect(await readSession(mine)).toBeNull();
    await db.update(sessions).set({ userId: id });
    expect(await readSession(mine)).not.toBeNull(); // put back as it was
    const half = await start(id, "code", author);
    await db.update(sessions).set({ stage: "full" });
    expect(await readSession(half)).toBeNull();
    const token = random(32);
    await db.insert(sessions).values({ userId: boss, stage: "full", tokenHash: b64(sha256(token)), authorSecret: lockAuthor(newAuthorSecret(), token), mac: row.mac });
    expect(await readSession(b64(token))).toBeNull();
  });

  test("cannot make themselves an admin or re-enable an account", async () => {
    const { id, author } = await make1();
    const token = await start(id, "full", author);
    await db.update(users).set({ role: "admin" }).where(eq(users.id, id));
    expect(await readSession(token)).toBeNull();
    expect(await a.checkPassword(NEW.username, NEW.password)).toBeNull();
  });

  test("cannot swap a password hash in from another account", async () => {
    const { id } = await make1();
    const victim = await reader("sample_admin");
    const [mine] = await db.select().from(users).where(eq(users.id, id));
    await db.update(users).set({ password: mine.password, authorSecret: mine.authorSecret }).where(eq(users.id, victim.id));
    expect(await a.checkPassword("sample_admin", NEW.password)).toBeNull();
  });

  test("cannot change text, status, dates or history without it showing, and an admin cannot re-sign it by accident", async () => {
    const me = await reader(ME.username), admin = await reader("sample_admin");
    const damaged = async (id: number) => (await getPost(me, id))!.damaged;
    const [a1239] = await db.select().from(complaints).where(eq(complaints.id, 1239));
    await db.update(complaints).set({ status: "resolved" }).where(eq(complaints.id, 1247));
    expect(await damaged(1247)).toBe(true);
    expect(await changeStatus(admin.id, 1247, "resolved", "rejected", "x")).toBe(false);
    await db.update(complaints).set({ body: a1239.body }).where(eq(complaints.id, 1231));
    expect(await damaged(1231)).toBe(true);
    await db.update(complaints).set({ createdAt: new Date(0) }).where(eq(complaints.id, 1214));
    expect(await damaged(1214)).toBe(true);
    await db.update(statusEvents).set({ status: "rejected" }).where(and(eq(statusEvents.complaintId, 1239), eq(statusEvents.status, "review")));
    expect(await damaged(1239)).toBe(true);
    expect(await damaged(1203)).toBe(false);
  });

  test("cannot break the feed by writing rubbish into one post", async () => {
    const me = await reader(ME.username);
    await db.update(complaints).set({ body: "rubbish", title: "", mac: "" }).where(eq(complaints.id, 1239));
    expect((await listPosts(me)).filter((p) => !p.damaged)).toHaveLength(5); // #1228 is damaged in the sample data
  });

  test("cannot slip in a key of their own", async () => {
    await db.update(keys).set({ fingerprint: "0000" }).where(eq(keys.purpose, "seal"));
    forgetKeys();
    await expect(keyring()).rejects.toThrow("integrity");
    forgetKeys();
  });

  // The promise the whole site rests on.
  test("cannot find out who wrote a post, even with every key the site has", async () => {
    const me = await reader(ME.username), other = await reader("sample_reader");
    await setMeToo(me, 1214, true);
    const posts = await db.select().from(complaints), answers = await db.select().from(replies);
    expect(posts.filter((p) => wroteIt(me, p.authorTag))).toHaveLength(3); // the author can
    expect(posts.filter((p) => wroteIt(other, p.authorTag))).toHaveLength(0);
    // No two tags are alike, so two posts by one person can't be linked either.
    const tags = [...posts, ...answers].map((p) => p.authorTag);
    expect(new Set(tags).size).toBe(tags.length);
    // Everything the site itself can open about an account, and the whole session table: no author secret in it.
    const secrets = await Promise.all([ME.username, "sample_admin", "sample_writer", "sample_reader"].map(async (n) => (await a.checkPassword(n, SAMPLE_PASSWORD))!.author));
    await start(me.id, "full", secrets[0]);
    const site = (await keyring())["key"]("content", 1);
    // The wrong key gives an error or, about once in 120 times, garbage. So look for the secrets themselves.
    const opened = (locked: string) => { try { return b64(site.decrypt!(unb64(locked))); } catch { return null; } };
    expect(opened(b64(site.encrypt!(secrets[0])))).toBe(b64(secrets[0])); // it would show up here if the site's key did open it
    for (const row of [...(await db.select().from(users)), ...(await db.select().from(sessions))]) expect(secrets.map(b64)).not.toContain(opened(row.authorSecret));
    // And no column anywhere joins a complaint, reply, Me too or report to a user.
    const links = await db.execute(sql`select table_name, column_name from information_schema.columns where table_schema = 'public' and table_name in ('complaints', 'replies', 'me_too', 'reports') and column_name ~ 'user|account|author_id|reporter'`);
    expect(links.rows).toEqual([]);
  });
});

test("new passwords need a small letter, a capital, a number and a symbol", () => {
  expect(passwordProblem("Blue_river_42", "karim")).toBeUndefined();
  expect(passwordProblem("নদীর Blue-river 42")).toBeUndefined();
  expect(passwordProblem("Ab_1")).toBe("Use at least 10 characters.");
  expect(passwordProblem("correct horse")).toBe("Add a capital letter, a number and a symbol like _ or !.");
  expect(passwordProblem("Blueriver42")).toBe("Add a symbol like _ or !.");
  expect(passwordProblem("BLUE_RIVER_XY")).toBe("Add a small letter and a number.");
  expect(passwordProblem("Karim_river_42", "karim")).toBe("Don't put your username in it.");
});
