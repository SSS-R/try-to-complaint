// SAMPLE DATA ONLY. Run with `npm run db:seed`; fills an empty test database and changes nothing otherwise.
import { eq } from "drizzle-orm";
import { createAccount, type NewAccount } from "../auth/accounts.ts";
import { authorKey, signAuthor, type Reader } from "../auth/author.ts";
import { b64, utf8 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { COMPLAINTS, ME, type Reply } from "../mock/data.ts";
import { db } from "./index.ts";
import { complaints, meToo, users } from "./schema.ts";
import { write } from "./sealed.ts";

// Test accounts for the test database. The live site never gets these: see the check at the bottom.
export const SAMPLE_PASSWORD = "sample-pass-447";
export const SAMPLE_TOTP = utf8("ttc sample app secre"); // 20 bytes; scan or type it once from the README
const SAMPLE = { phone: "01700000000", department: "CSE", password: SAMPLE_PASSWORD, totp: SAMPLE_TOTP, confirmed: true };
const PEOPLE: NewAccount[] = [
  { ...SAMPLE, username: ME.username, email: ME.email },
  { ...SAMPLE, username: "sample_admin", email: "sample.admin@g.bracu.ac.bd", role: "admin" },
  { ...SAMPLE, username: "sample_writer", email: "sample.writer@g.bracu.ac.bd" },
  { ...SAMPLE, username: "sample_reader", email: "sample.reader@g.bracu.ac.bd" },
];

const dhaka = (at: string) => new Date(`${at}+06:00`);

export async function seed(iterations?: number) {
  if ((await db().select({ id: users.id }).from(users).limit(1)).length) return false;
  const readers: Reader[] = [];
  for (const p of PEOPLE) {
    const made = await createAccount({ ...p, iterations });
    if ("taken" in made) throw new Error("Sample account exists already");
    readers.push({ id: made.id, admin: p.role === "admin", author: authorKey(made.author) });
  }
  const [me, admin, writer, reader] = readers;
  await db().update(users).set({ inboxSeenAt: dhaka("2026-12-10T00:00:00") }).where(eq(users.id, me.id));
  await write(async (w) => {
    for (const c of COMPLAINTS) {
      const complaintId = Number(c.plate);
      await w.add("complaints", {
        id: complaintId, authorTag: signAuthor(c.mine ? me : writer), board: c.board,
        title: c.title, body: c.body, status: c.status, createdAt: dhaka(c.createdAt),
      });
      for (const e of c.timeline) await w.add("statusEvents", { complaintId, status: e.status, note: e.note, at: dhaka(e.at) });
      // A Me too names nobody, so sample ones need no accounts.
      await w.tx.insert(meToo).values(Array.from({ length: c.meToo }, () => ({ complaintId, tag: b64(random(32)) })));
      const add = async (rs: Reply[], parentId: number | null, depth: number) => {
        for (const r of rs) {
          const row = await w.add("replies", { complaintId, parentId, depth, official: r.official, body: r.body, authorTag: signAuthor(r.official ? admin : reader), createdAt: dhaka(r.at) });
          await add(r.replies ?? [], row!.id, depth + 1);
        }
      };
      await add(c.replies, null, 0);
    }
    // What an attacker with database access might do: put #1247's text on #1228. The MAC no longer fits.
    const [other] = await w.tx.select({ body: complaints.body }).from(complaints).where(eq(complaints.id, 1247));
    await w.tx.update(complaints).set(other).where(eq(complaints.id, 1228));
  });
  return true;
}

if (import.meta.main) {
  if (!(process.env.DATABASE_URL ?? "").endsWith("_dev")) throw new Error("Refusing to seed: DATABASE_URL must point at a database whose name ends in _dev.");
  console.log((await seed()) ? "Sample data added." : "The database already has data. Nothing changed.");
  process.exit();
}
