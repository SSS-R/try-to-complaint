// The only way in and out of the protected tables. Encrypts on write, then puts a MAC over the whole row
// (encrypt-then-MAC). On read the MAC is checked first, and a row that fails is never decrypted.
import { and, eq, getTableColumns, isNotNull, like, not, or, type Column } from "drizzle-orm";
import { keyring, type Keyring } from "../kms/keys.ts";
import type { KeyPurpose } from "../domain/boards.ts";
import { db, type Db } from "./index.ts";
import { auditLog, complaints, motions, replies, reports, sessions, statusEvents, users, votes } from "./schema.ts";

const RECORDS = {
  users: { table: users, purpose: "details", sealed: ["username", "email", "phone", "department", "totp"], open: ["inboxSeenAt", "totpStep"] },
  complaints: { table: complaints, purpose: "content", sealed: ["title", "body", "hiddenReason"], open: [] },
  statusEvents: { table: statusEvents, purpose: "content", sealed: ["note"], open: [] },
  replies: { table: replies, purpose: "content", sealed: ["body"], open: [] },
  reports: { table: reports, purpose: "content", sealed: ["note"], open: [] },
  auditLog: { table: auditLog, purpose: "content", sealed: ["detail"], open: [] },
  motions: { table: motions, purpose: "content", sealed: [], open: [] },
  votes: { table: votes, purpose: "content", sealed: [], open: [] },
  sessions: { table: sessions, purpose: "content", sealed: [], open: ["seenAt"] },
} as const; // open = columns the MAC leaves out because they change all the time and protect nothing

// Columns added after rows were already signed. While one is empty the MAC leaves it out, so the older rows still check.
// Filling it in, or emptying it again, changes what is covered and breaks the MAC like any other change.
const LATER: Partial<Record<keyof typeof RECORDS, readonly string[]>> = { replies: ["source"], users: ["emailAt"] };

export type RecordName = keyof typeof RECORDS;
export type Row<K extends RecordName> = (typeof RECORDS)[K]["table"]["$inferSelect"];
type New<K extends RecordName> = Omit<(typeof RECORDS)[K]["table"]["$inferInsert"], "mac">;
type Any = Record<string, unknown>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// What the MAC covers: the table's name and every column with its name, so nothing can be moved or swapped.
function covered(name: RecordName, row: Any) {
  const skip: readonly string[] = [...RECORDS[name].open, "mac"];
  const cols = Object.keys(getTableColumns(RECORDS[name].table)).filter((k) => !skip.includes(k) && !(row[k] === null && LATER[name]?.includes(k))).sort();
  return JSON.stringify([name, ...cols.map((k) => [k, row[k] instanceof Date ? (row[k] as Date).toISOString() : row[k]])]);
}

export const intact = <K extends RecordName>(k: Keyring, name: K, row: Row<K>) => k.tagMatches(covered(name, row), row.mac);

// The row with its text readable, or null when the MAC does not match.
export function open<K extends RecordName>(k: Keyring, name: K, row: Row<K>): Row<K> | null {
  if (!intact(k, name, row)) return null;
  const out: Any = { ...row };
  for (const c of RECORDS[name].sealed) if (out[c] !== null) out[c] = k.decrypt(RECORDS[name].purpose, out[c] as string);
  return out as Row<K>;
}

export class Writer {
  readonly k: Keyring;
  readonly tx: Tx;
  constructor(k: Keyring, tx: Tx) { this.k = k; this.tx = tx; }

  private seal(name: RecordName, values: Any) {
    const { sealed, purpose } = RECORDS[name];
    const out = { ...values };
    for (const c of sealed) if (typeof out[c] === "string") out[c] = this.k.encrypt(purpose, out[c]);
    return out;
  }
  private table(name: RecordName) { return RECORDS[name].table as typeof complaints; } // only id and mac are used here

  // Undefined when a unique rule says this row already exists.
  async add<K extends RecordName>(name: K, values: New<K>): Promise<Row<K> | undefined> {
    const t = this.table(name);
    const [row] = await this.tx.insert(t).values(this.seal(name, values) as typeof t.$inferInsert).onConflictDoNothing().returning();
    if (!row) return undefined;
    await this.tx.update(t).set({ mac: this.k.tag(covered(name, row)) }).where(eq(t.id, row.id));
    return row as unknown as Row<K>;
  }

  // Locks the row, checks its MAC and `when`, then writes. False when any of that says no.
  // A row someone tampered with is never re-signed, so tampering cannot be washed away by a later edit.
  async change<K extends RecordName>(name: K, id: number, values: Partial<New<K>>, when: (row: Row<K>) => boolean = () => true) {
    const row = await this.lock(name, id);
    if (!row || !when(row)) return false;
    await this.put(name, { ...row, ...this.seal(name, values) });
    return true;
  }
  async lock<K extends RecordName>(name: K, id: number) {
    const t = this.table(name);
    const [row] = await this.tx.select().from(t).where(eq(t.id, id)).for("update");
    return row && intact(this.k, name, row as unknown as Row<K>) ? (row as unknown as Row<K>) : null;
  }
  private async put(name: RecordName, row: Any) {
    const t = this.table(name);
    const { id, ...rest } = row;
    await this.tx.update(t).set({ ...rest, mac: this.k.tag(covered(name, row)) }).where(eq(t.id, id as number));
  }

  // Encrypts and signs one row again with the current keys.
  async renew(name: RecordName, id: number) {
    const row = await this.lock(name, id);
    if (!row) return false;
    await this.put(name, this.seal(name, open(this.k, name, row) as Any));
    return true;
  }
}

// One transaction. The keys are loaded first because that needs its own connection.
export async function write<T>(fn: (w: Writer) => Promise<T>) {
  const k = await keyring();
  return db().transaction((tx) => fn(new Writer(k, tx)));
}

// Rows still on an older key of this kind.
export async function behind(k: Keyring, purpose: KeyPurpose) {
  const out: { name: RecordName; id: number }[] = [];
  for (const name of Object.keys(RECORDS) as RecordName[]) {
    if (name === "sessions") continue; // gone within 12 hours anyway, and one ending halfway would hold up the rotation
    const { table, sealed, purpose: own } = RECORDS[name];
    const cols = getTableColumns(table) as unknown as Record<string, Column>;
    const check: readonly string[] = purpose === "seal" ? ["mac"] : purpose === own ? sealed : [];
    if (!check.length) continue;
    const old = or(...check.map((c) => and(isNotNull(cols[c]), not(like(cols[c], `${k.prefix(purpose)}%`)))));
    for (const { id } of await db().select({ id: table.id }).from(table).where(old)) out.push({ name, id });
  }
  return out;
}
