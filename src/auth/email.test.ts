import { eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/db";
import { throttle, users } from "@/db/schema";
import { SAMPLE_PASSWORD } from "@/db/seed";
import { freshDb } from "@/domain/test-db";
import { ME } from "@/mock/data";
import * as a from "./accounts";
import { checkEmailCode, sendEmailCode } from "./email";

let db: Db;
let make: () => Promise<Db>;
let mails: { to: string[]; text: string }[];
beforeAll(async () => { make = await freshDb(); }, 60_000);
beforeEach(async () => {
  db = await make();
  mails = [];
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("MAIL_FROM", "Test <codes@example.test>");
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => { mails.push(JSON.parse(init.body as string)); return Response.json({ id: "1" }); }); // no test ever sends an email
}, 60_000);
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const EMAIL = "rahim@g.bracu.ac.bd", NOW = Date.UTC(2027, 0, 1, 12, 0, 0);
const signUp = async (username: string, email = EMAIL) => {
  const r = await a.createAccount({ username, email, phone: "01712345678", department: "CSE", password: "correct horse", iterations: 10 });
  if ("taken" in r) throw new Error(r.taken);
  return r.id;
};
const user = async (id: number) => (await a.getUser(id))!;
const send = async (id: number, email = EMAIL, at = NOW) => { expect(await sendEmailCode(id, email, at)).toBe(true); return /\d{6}/.exec(mails.at(-1)!.text)![0]; };

test("the right code confirms, with or without a space, for 80 seconds at least and 90 at most", async () => {
  const id = await signUp("rahim"), code = await send(id);
  expect(mails[0].to).toEqual([EMAIL]);
  expect(JSON.stringify(mails)).not.toMatch(/"[^"]*rahim(?!@)/); // the username is not in it
  expect(await checkEmailCode(id, EMAIL, `${code.slice(0, 3)} ${code.slice(3)}`, NOW)).toBe("ok");
  expect(await checkEmailCode(id, EMAIL, code, NOW + 89_999)).toBe("ok");
  expect(await checkEmailCode(id, EMAIL, code, NOW + 90_000)).toBe("wrong");
  const late = await send(id, EMAIL, NOW + 9_999); // sent just before the code changes
  expect(await checkEmailCode(id, EMAIL, late, NOW + 89_999)).toBe("ok");
  expect(await checkEmailCode(id, EMAIL, late, NOW + 99_999)).toBe("wrong");
});

test("a code only fits the account and the address it was sent for", async () => {
  const id = await signUp("rahim"), other = await signUp("karim"), code = await send(id);
  expect(await checkEmailCode(other, EMAIL, code, NOW)).toBe("wrong");
  expect(await checkEmailCode(id, "karim@g.bracu.ac.bd", code, NOW)).toBe("wrong");
  for (const bad of ["", "12345", "abcdef", `${code}0`]) expect(await checkEmailCode(id, EMAIL, bad, NOW)).toBe("wrong");
});

test("guessing stops after ten tries for one address, whichever account asks", async () => {
  const id = await signUp("rahim"), other = await signUp("karim"), code = await send(id);
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 10; i++) expect(await checkEmailCode(i % 2 ? id : other, EMAIL, wrong, NOW)).toBe("wrong");
  expect(await checkEmailCode(id, EMAIL, code, NOW)).toBe("wait"); // even the right one
  await db.update(throttle).set({ until: new Date(Date.now() - 1000) });
  expect(await checkEmailCode(id, EMAIL, code, NOW)).toBe("ok");
});

test("five emails an hour per address, and per person", async () => {
  const id = await signUp("rahim"), other = await signUp("karim");
  for (let i = 0; i < 5; i++) expect(await sendEmailCode(i % 2 ? id : other, EMAIL)).toBe(true);
  expect(await sendEmailCode(id, EMAIL)).toBe(false);
  for (let i = 0; i < 6; i++) await sendEmailCode(other, `x${i}@g.bracu.ac.bd`);
  expect(mails.length).toBe(7); // 3 of the first five were theirs, so 2 more
});

test("a refused or failed email is reported, and logs neither the address nor the code", async () => {
  const id = await signUp("rahim"), log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async () => Response.json({ name: "daily_quota_exceeded", message: EMAIL }, { status: 429 }));
  expect(await sendEmailCode(id, EMAIL)).toBe(false);
  vi.stubGlobal("fetch", async () => { throw new TypeError(`failed for ${EMAIL}`); });
  expect(await sendEmailCode(id, EMAIL)).toBe(false);
  expect(JSON.stringify(log.mock.calls)).toContain("daily_quota_exceeded");
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/rahim|\d{6}/);
  log.mockRestore();
});

test("an address belongs to whoever confirms it, not to whoever typed it first", async () => {
  const squatter = await signUp("squatter"), owner = await signUp("rahim");
  expect(await a.emailTaken(EMAIL)).toBe(false);
  expect(await a.confirmEmail(await user(owner))).toBe(true);
  expect(await a.emailTaken("RAHIM@g.bracu.ac.bd")).toBe(true);
  expect(await a.confirmEmail(await user(squatter))).toBe(false);
  await expect(signUp("third")).rejects.toThrow("email");
});

test("no authenticator before the address is confirmed", async () => {
  const id = await signUp("rahim");
  expect(await a.finishSetup(id)).toBeNull();
  expect(await a.confirmEmail(await user(id))).toBe(true);
  expect(await a.finishSetup(id)).toHaveLength(10);
});

test("a mistyped address can be corrected until it is confirmed, and an old page can't confirm the wrong one", async () => {
  const id = await signUp("rahim", "rahmi@g.bracu.ac.bd"), stale = await user(id);
  expect(await a.correctEmail(id, EMAIL)).toBe(true);
  expect(await a.confirmEmail(stale)).toBe(false);
  expect(await a.confirmEmail(await user(id))).toBe(true);
  expect(await a.correctEmail(id, "other@g.bracu.ac.bd")).toBe(false);
  expect((await user(id)).email).toBe(EMAIL);
});

test("changing the address later needs a confirmed one; other details don't", async () => {
  const { user: me } = (await a.checkPassword(ME.username, SAMPLE_PASSWORD))!;
  const { username, email, phone } = me, details = { username, email, phone, department: "EEE" };
  expect(await a.updateDetails(me.id, details)).toBeNull();
  await expect(a.updateDetails(me.id, { ...details, email: EMAIL })).rejects.toThrow();
  expect((await user(me.id)).email).toBe(email);
  expect(await a.updateDetails(me.id, { ...details, email: EMAIL }, true)).toBeNull();
  expect(await user(me.id)).toMatchObject({ email: EMAIL, department: "EEE" });
  expect(await a.emailTaken(email)).toBe(false); // the old one is free again
});

test("marking an address confirmed in the database breaks the account's seal, and so does unmarking one", async () => {
  const id = await signUp("rahim");
  await db.update(users).set({ emailAt: new Date() }).where(eq(users.id, id));
  expect(await a.getUser(id)).toBeNull();
  const { user: me } = (await a.checkPassword(ME.username, SAMPLE_PASSWORD))!;
  await db.update(users).set({ emailAt: null }).where(eq(users.id, me.id));
  expect(await a.getUser(me.id)).toBeNull();
});
