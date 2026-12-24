// Tests only: the same table scripts as noah gets, in a throwaway in-memory Postgres with the sample data.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { checkPassword } from "@/auth/accounts";
import { authorKey, type Reader } from "@/auth/author";
import type { Db } from "@/db";
import { SAMPLE_PASSWORD, seed } from "@/db/seed";
import { newMasterKey } from "@/kms/keys";

const switchTo = (pg: PGlite) => ((globalThis as { ttcDb?: Db }).ttcDb = drizzle(pg) as unknown as Db);

export async function freshDb() {
  process.env.MASTER_KEY = newMasterKey();
  const pg = new PGlite();
  for (const f of readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort()) await pg.exec(readFileSync(`drizzle/${f}`, "utf8"));
  switchTo(pg);
  await seed(10);
  const copy = await pg.dumpDataDir("none");
  return async () => switchTo(new PGlite({ loadDataDir: copy }));
}

export async function reader(username: string): Promise<Reader> {
  const { user, author } = (await checkPassword(username, SAMPLE_PASSWORD))!;
  return { id: user.id, admin: user.role === "admin", author: authorKey(author) };
}
