// Key management: make, store, hand out and rotate the site's keys.
//   details  RSA-2048  user details          content  P-256   complaints and other written text
//   seal     HMAC      the MAC on every row   lookup   HMAC    finding an account by username or email
// Private parts sit in the database encrypted under the master RSA key. The master key is only in MASTER_KEY.
import { and, asc, eq } from "drizzle-orm";
import { b64, concat, equal, fromBig, hex, text, toBig, unb64, utf8 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { decrypt, encryptor, privateFrom, publicPoint } from "../crypto/elgamal.ts";
import { hmac, hmacKey, hmacWith, type HmacKey } from "../crypto/hmac.ts";
import { pack, unpack } from "../crypto/p256.ts";
import { rsaDecrypt, rsaEncrypt, rsaFromPrimes, rsaGenerate, type RsaPrivate } from "../crypto/rsa.ts";
import { sha256 } from "../crypto/sha256.ts";
import { db, type Db } from "../db/index.ts";
import { keys } from "../db/schema.ts";
import { KEY_PURPOSES, type KeyPurpose } from "../domain/boards.ts";

type Cipher = "details" | "content";
type KeyRow = typeof keys.$inferSelect;
type Tx = Pick<Db, "select" | "insert" | "update">;

let master: { rsa: RsaPrivate; mac: HmacKey } | undefined;
function masterKey() {
  if (master) return master;
  const secret = unb64(process.env.MASTER_KEY ?? "");
  if (secret.length !== 256) throw new Error("MASTER_KEY is not set. Sharing a database? Use the same key as your group. Only a new, empty database needs `npm run keys:master`.");
  return (master = { rsa: rsaFromPrimes(toBig(secret.subarray(0, 128)), toBig(secret.subarray(128))), mac: hmacKey(hmac(secret, utf8("key table"))) });
}
export function newMasterKey() {
  const { p, q } = rsaGenerate();
  return b64(concat(fromBig(p, 128), fromBig(q, 128)));
}

const rowTag = (r: Omit<KeyRow, "id" | "createdAt" | "mac">) =>
  hmacWith(masterKey().mac, utf8(JSON.stringify([r.purpose, r.version, r.status, r.publicKey, r.wrapped, r.fingerprint])));

const short = (b: Uint8Array) => hex(b.subarray(0, 8)).replace(/(.{4})(?=.)/g, "$1:");

function make(purpose: KeyPurpose, version: number) {
  let secret: Uint8Array, publicKey: Uint8Array | null = null;
  if (purpose === "details") {
    const k = rsaGenerate();
    secret = concat(fromBig(k.p, 128), fromBig(k.q, 128));
    publicKey = fromBig(k.n, 256);
  } else if (purpose === "content") {
    const d = privateFrom(random(64));
    secret = fromBig(d, 32);
    publicKey = pack(publicPoint(d));
  } else secret = random(32);
  const row = {
    purpose, version, status: "active" as const, publicKey: publicKey && b64(publicKey),
    wrapped: b64(rsaEncrypt(masterKey().rsa, secret)), fingerprint: short(sha256(publicKey ?? hmac(secret, utf8("fingerprint")))),
  };
  return { ...row, mac: b64(rowTag(row)) };
}

type Ready = { encrypt?: (m: Uint8Array) => Uint8Array; decrypt?: (c: Uint8Array) => Uint8Array; mac?: HmacKey };
const unwrapped = new Map<string, Ready>(); // by wrapped text, so a reload does not repeat the slow part

function unwrap(r: KeyRow): Ready {
  if (!equal(rowTag(r), unb64(r.mac))) throw new Error(`Key ${r.purpose} v${r.version} failed its integrity check.`);
  let ready = unwrapped.get(r.wrapped);
  if (ready) return ready;
  const secret = rsaDecrypt(masterKey().rsa, unb64(r.wrapped));
  if (r.purpose === "details") {
    const k = rsaFromPrimes(toBig(secret.subarray(0, 128)), toBig(secret.subarray(128)));
    ready = { encrypt: (m) => rsaEncrypt(k, m), decrypt: (c) => rsaDecrypt(k, c) };
  } else if (r.purpose === "content") {
    const d = toBig(secret);
    ready = { encrypt: encryptor(unpack(unb64(r.publicKey!))), decrypt: (c) => decrypt(d, c) };
  } else ready = { mac: hmacKey(secret) };
  unwrapped.set(r.wrapped, ready);
  return ready;
}

const split = (s: string) => {
  const [, v, data] = /^v(\d+)\.([\w-]*)$/.exec(s) ?? [];
  if (!v) throw new Error("Not a sealed value");
  return { version: Number(v), data: unb64(data) };
};

// Text already opened, so the feed does not decrypt the same posts on every visit. Only in this server's memory.
// ponytail: drops the oldest entries past a fixed count; give it a byte limit if memory ever gets tight.
const opened = new Map<string, string>();
const KEEP = 20_000;

export class Keyring {
  readonly rows: KeyRow[];
  private ready = new Map<string, Ready>();
  private active = {} as Record<KeyPurpose, number>;
  constructor(rows: KeyRow[]) {
    this.rows = rows;
    for (const r of rows) {
      this.ready.set(r.purpose + r.version, unwrap(r));
      if (r.status === "active") this.active[r.purpose] = r.version;
    }
  }
  private key(purpose: KeyPurpose, version: number) {
    const k = this.ready.get(purpose + version);
    if (!k) throw new Error(`No ${purpose} key v${version}`);
    return k;
  }
  prefix(purpose: KeyPurpose) { return `v${this.active[purpose]}.`; }
  // For showing a record as it is stored. A damaged one may hold anything, so this never throws.
  about(purpose: KeyPurpose, sealed: string) {
    const version = Number(/^v(\d+)\./.exec(sealed)?.[1]);
    return this.rows.find((r) => r.purpose === purpose && r.version === version);
  }

  encrypt(purpose: Cipher, value: string) {
    return this.prefix(purpose) + b64(this.key(purpose, this.active[purpose]).encrypt!(utf8(value)));
  }
  decrypt(purpose: Cipher, sealed: string) {
    const known = opened.get(sealed);
    if (known !== undefined) return known;
    const { version, data } = split(sealed);
    const value = text(this.key(purpose, version).decrypt!(data));
    opened.set(sealed, value);
    if (opened.size > KEEP) opened.delete(opened.keys().next().value!);
    return value;
  }
  tag(value: string) { return this.prefix("seal") + b64(hmacWith(this.key("seal", this.active.seal).mac!, utf8(value))); }
  tagMatches(value: string, tag: string) {
    try {
      const { version, data } = split(tag);
      return equal(hmacWith(this.key("seal", version).mac!, utf8(value)), data);
    } catch { return false; }
  }
  // For finding things without storing them readably. This key never rotates: old values could not be recomputed.
  lookup(value: string) { return b64(hmacWith(this.key("lookup", this.active.lookup).mac!, utf8(value))); }
}

const FRESH_MS = 10_000;
const cache = new WeakMap<Db, { at: number; ring: Promise<Keyring> }>();

// The current keys. The first call on an empty database makes them. Call it before opening a transaction.
export function keyring(): Promise<Keyring> {
  const d = db(), hit = cache.get(d);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.ring;
  const ring = load(d);
  cache.set(d, { at: Date.now(), ring });
  ring.catch(() => cache.delete(d));
  return ring;
}
async function load(d: Db) {
  const read = () => d.select().from(keys).orderBy(asc(keys.id));
  let rows = await read();
  const missing = KEY_PURPOSES.filter((p) => !rows.some((r) => r.purpose === p && r.status === "active"));
  if (missing.length) {
    if (rows.length) throw new Error("A key is missing from the key table.");
    await d.insert(keys).values(missing.map((p) => make(p, 1))).onConflictDoNothing();
    rows = await read();
  }
  return new Keyring(rows);
}
export const forgetKeys = () => { cache.delete(db()); };

async function setStatus(tx: Tx, r: KeyRow, status: KeyRow["status"]) {
  await tx.update(keys).set({ status, mac: b64(rowTag({ ...r, status })) }).where(eq(keys.id, r.id));
}
// A new version takes over for everything written from now on. The old one stays readable.
export async function addVersion(tx: Tx, purpose: KeyPurpose) {
  const rows = await tx.select().from(keys).where(eq(keys.purpose, purpose)).for("update");
  for (const r of rows) if (r.status === "active") await setStatus(tx, r, "retiring");
  const version = Math.max(...rows.map((r) => r.version)) + 1;
  await tx.insert(keys).values(make(purpose, version));
  return version;
}
export async function retireOld(tx: Tx, purpose: KeyPurpose) {
  for (const r of await tx.select().from(keys).where(and(eq(keys.purpose, purpose), eq(keys.status, "retiring")))) await setStatus(tx, r, "retired");
}
