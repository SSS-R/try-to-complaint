// `npm run make-admin -- <username>`: turns an existing account into the first admin. After that the admins vote (src/domain/votes.ts).
import { eq } from "drizzle-orm";
import { activeAdmins } from "../domain/votes.ts";
import { keyring } from "../kms/keys.ts";
import { db } from "./index.ts";
import { users } from "./schema.ts";
import { write } from "./sealed.ts";

const k = await keyring();
if ((await activeAdmins(db(), k)).length) {
  console.log("There is already an admin. They can suggest someone under Admin, Users, and every admin votes.");
  process.exit(1);
}
const [user] = await db().select({ id: users.id }).from(users).where(eq(users.usernameHash, k.lookup(`username ${(process.argv[2] ?? "").toLowerCase()}`)));
const done = user && (await write((w) => w.change("users", user.id, { role: "admin" }, (u) => !u.disabledAt)));
console.log(done ? "Done. They need to sign in again." : "No such account, or it is disabled or failed its integrity check.");
process.exit(done ? 0 : 1);
