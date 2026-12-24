// `npm run keys:master`: makes the master key once and adds it to .env.local. Never prints it.
// Without this key nothing in the database can be read again, so keep a copy somewhere safe before going live.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { newMasterKey } from "./keys.ts";

const FILE = ".env.local";
if (existsSync(FILE) && /^MASTER_KEY=/m.test(readFileSync(FILE, "utf8"))) console.log("There is a master key already. Nothing changed.");
else {
  appendFileSync(FILE, `\nMASTER_KEY=${newMasterKey()}\n`);
  console.log("Master key added to .env.local.");
}
