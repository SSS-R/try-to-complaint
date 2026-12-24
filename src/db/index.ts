import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export type Db = NodePgDatabase;

// On globalThis so dev reloads reuse one pool. Tests put an in-memory database here instead.
const g = globalThis as { ttcDb?: Db };

function connect(): Db {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. It belongs in .env.local.");
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
  // Without a listener, noah restarting while a connection is idle would crash the whole site.
  pool.on("error", (e) => console.error("Database connection lost:", e.message));
  return drizzle(pool);
}

export const db = () => (g.ttcDb ??= connect());
