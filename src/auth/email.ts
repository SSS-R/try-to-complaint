// Emailed codes, to prove an address belongs to the person who typed it: when signing up and when changing the address.
// Nothing about a code is stored. Like the authenticator's, it is worked out again to check it: from a secret made of the
// lookup key, the account and the address, plus the time. So a code only fits the account and address it was sent for.
import { equal, utf8 } from "../crypto/bytes.ts";
import { totp } from "../crypto/totp.ts";
import { keyring } from "../kms/keys.ts";
import { allow, clearTries } from "./accounts.ts";
import { LIVE } from "./cookie.ts";

// The code changes every 10 seconds and the last 9 count, so one works for 80 to 90 seconds.
const STEP = 10_000, COUNT = 9;

async function codesFor(userId: number, email: string, now: number) {
  const secret = utf8((await keyring()).lookup(`email code ${userId} ${email}`));
  return Array.from({ length: COUNT }, (_, i) => totp(secret, Math.floor(now / STEP) - i));
}

// False when it could not be sent, or when this address or person has had enough of them.
export async function sendEmailCode(userId: number, email: string, now = Date.now()) {
  const free = await Promise.all([allow(`mail to ${email}`, 5, 60), allow(`mail by ${userId}`, 5, 60)]);
  return !free.includes(false) && send(email, (await codesFor(userId, email, now))[0]);
}

// Tries are counted per address, so making more accounts doesn't buy more guesses.
export async function checkEmailCode(userId: number, email: string, code: string, now = Date.now()) {
  const tries = `email code ${email}`;
  if (!(await allow(tries, 10, 60))) return "wait" as const;
  const typed = utf8(code.replace(/\s/g, "")), codes = await codesFor(userId, email, now);
  if (!codes.some((c) => equal(utf8(c), typed))) return "wrong" as const;
  await clearTries(tries);
  return "ok" as const;
}

const body = (code: string) => `Your code is ${code}

It stops working after 90 seconds. Type it on the Try To Complaint page you have open.

Didn't ask for it? Ignore this email: someone typed your address by mistake.
Nobody from the site will ever ask you for this code.
`;

async function send(to: string, code: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) {
    if (LIVE) console.error("RESEND_API_KEY or MAIL_FROM is not set, so no code was sent.");
    else console.log(`\n  Emailed code for ${to}: ${code}\n`); // on a dev PC without a key
    return !LIVE;
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: "Your Try To Complaint code", text: body(code) }),
    });
    if (!r.ok) console.error("Resend refused an email:", r.status, ((await r.json().catch(() => null)) as { name?: string } | null)?.name); // never the address or the code
    return r.ok;
  } catch (e) {
    console.error("Resend could not be reached:", (e as Error).name);
    return false;
  }
}
