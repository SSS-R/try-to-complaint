// Three posts or replies hidden within 30 days stop a student from posting for 7 days.
// Nothing is stored and nobody is named: only the writer's own session can tell which hidden posts are theirs
// (src/auth/author.ts), so the count is made when they open a form and again when they send it.
import { gt } from "drizzle-orm";
import { wroteIt, type Reader } from "@/auth/author";
import { db } from "@/db";
import { complaints, replies } from "@/db/schema";
import { intact } from "@/db/sealed";
import { keyring } from "@/kms/keys";
import { shortTime } from "./time.ts";

const STRIKES = 3, WITHIN = 30, LASTS = 7, DAY = 864e5;

// The pause runs from the newest hiding that made three within 30 days.
export function pauseEnd(hidden: Date[], now: Date) {
  const t = hidden.map(Number).sort((a, b) => b - a);
  const last = t.find((x, i) => x - t[i + STRIKES - 1] <= WITHIN * DAY); // false once there are fewer than three left
  const end = last === undefined ? 0 : last + LASTS * DAY;
  return end > now.getTime() ? new Date(end) : null;
}

// ponytail: tries every post hidden in the last 37 days, about 5 microseconds each.
export async function pausedUntil(me: Reader) {
  if (me.admin) return null;
  const now = new Date(), since = new Date(now.getTime() - (WITHIN + LASTS) * DAY);
  const [k, posts, answers] = await Promise.all([
    keyring(),
    db().select().from(complaints).where(gt(complaints.hiddenAt, since)),
    db().select().from(replies).where(gt(replies.hiddenAt, since)),
  ]);
  // A row changed outside the site doesn't count, or editing the database could silence someone.
  const mine = [
    ...posts.filter((c) => wroteIt(me, c.authorTag) && intact(k, "complaints", c)),
    ...answers.filter((r) => wroteIt(me, r.authorTag) && intact(k, "replies", r)),
  ];
  return pauseEnd(mine.map((x) => x.hiddenAt!), now);
}

export const pauseText = (until: Date) => `You can't post or reply until ${shortTime(until)}. Admins hid at least ${STRIKES} of your posts or replies within ${WITHIN} days.`;
