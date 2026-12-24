// `npm run make-admin -- <username>`: turns an existing account into the first admin. After that, admins use the Users page.
import { eq } from "drizzle-orm";
import { keyring } from "../kms/keys.ts";
import { db } from "./index.ts";
import { users } from "./schema.ts";
import { write } from "./sealed.ts";

const name = (process.argv[2] ?? "").toLowerCase();
const [user] = await db().select({ id: users.id }).from(users).where(eq(users.usernameHash, (await keyring()).lookup(`username ${name}`)));
const done = user && (await write((w) => w.change("users", user.id, { role: "admin" })));
console.log(done ? "Done. They need to sign in again." : "No such account, or it failed its integrity check.");
process.exit(done ? 0 : 1);
