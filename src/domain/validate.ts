import { BOARDS, REPORT_REASONS, STATUSES, type BoardSlug } from "./boards.ts";

// Server actions can be called by anyone with any payload, so everything from outside goes through here.
export const LIMITS = { title: 120, body: 4000, reply: 2000, note: 500 };

// Postgres rejects NUL, and browsers submit line breaks as CRLF.
const clean = (v: unknown) => (typeof v === "string" ? v.replaceAll("\0", "").replace(/\r\n?/g, "\n").trim() : "");

export type ComplaintInput = { board: BoardSlug; title: string; body: string };
export type Errors = { board?: string; title?: string; body?: string };

export function parseComplaint(raw: { board: unknown; title: unknown; body: unknown }) {
  const board = BOARDS.find((b) => b.slug === raw.board)?.slug;
  const title = clean(raw.title).replace(/\s+/g, " ");
  const body = clean(raw.body);
  const errors: Errors = {};
  if (!board) errors.board = "Choose a board.";
  if (!title) errors.title = "Give your complaint a title.";
  else if (title.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`;
  if (!body) errors.body = "Describe what happened.";
  else if (body.length > LIMITS.body) errors.body = `Keep it under ${LIMITS.body} characters. This is ${body.length}.`;
  const input: ComplaintInput | null = board && !errors.title && !errors.body ? { board, title, body } : null;
  return { errors, values: { board: board ?? "", title, body }, input };
}

export function parseReply(raw: unknown) {
  const body = clean(raw);
  const error = !body ? "Write something first." : body.length > LIMITS.reply ? `Keep it under ${LIMITS.reply} characters. This is ${body.length}.` : undefined;
  return { body, error };
}

// Optional short text: a status note, a reason for hiding, details of a report.
export function parseNote(raw: unknown) {
  const note = clean(raw);
  return { note: note || null, error: note.length > LIMITS.note ? `Keep it under ${LIMITS.note} characters. This is ${note.length}.` : undefined };
}
export const parseReason = (v: unknown) => REPORT_REASONS.find((r) => r === v) ?? null;
export const parseStatus = (v: unknown) => STATUSES.find((s) => s === v) ?? null;

// Positive 32-bit integer, or null.
export function parseId(v: unknown) {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d{1,10}$/.test(v) ? Number(v) : NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

export const parseEmail = (v: unknown) => clean(v).toLowerCase();
export const emailProblem = (email: string) => {
  const at = email.indexOf("@");
  const plus = email.indexOf("+");

  if (plus !== -1 && at !== -1 && plus < at) {
    return "Leave out the + and what follows it, up to the @.";
  }

  return /^[a-z0-9._%-]{1,64}@g\.bracu\.ac\.bd$/.test(email)
    ? undefined
    : "Use your @g.bracu.ac.bd address.";
};

export type DetailErrors = { username?: string; email?: string; phone?: string; department?: string };

export function parseDetails(raw: { username: unknown; email: unknown; phone: unknown; department: unknown }) {
  const values = {
    username: clean(raw.username), email: parseEmail(raw.email), phone: clean(raw.phone).replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""),
    department: clean(raw.department).replace(/\s+/g, " "),
  };
  const errors: DetailErrors = {};
  if (!/^\w{3,20}$/.test(values.username)) errors.username = "Use 3 to 20 letters, numbers or underscores.";
  const wrong = emailProblem(values.email);
  if (wrong) errors.email = wrong;
  if (!/^01[3-9]\d{8}$/.test(values.phone)) errors.phone = "Use a Bangladeshi mobile number, like 01712345678.";
  if (values.department.length < 2 || values.department.length > 60) errors.department = "Enter your department.";
  return { values, errors, ok: !Object.keys(errors).length };
}

// For new and changed passwords. Sign-in never asks this, so passwords from before the rule (2027-01-01) keep working.
// The upper limit only stops someone posting megabytes.
const NEEDS: [RegExp, string][] = [[/\p{Ll}/u, "a small letter"], [/\p{Lu}/u, "a capital letter"], [/\d/, "a number"], [/[^\p{L}\p{M}\p{N}\s]/u, "a symbol like _ or !"]];
export const PASSWORD_HELP = "At least 10 characters, with a small letter, a capital letter, a number and a symbol like _ or !.";
export function passwordProblem(password: unknown, username = "") {
  if (typeof password !== "string" || password.length < 10) return "Use at least 10 characters.";
  if (password.length > 200) return "Keep it under 200 characters.";
  if (username && password.toLowerCase().includes(username.toLowerCase())) return "Don't put your username in it.";
  const missing = NEEDS.filter(([has]) => !has.test(password)).map(([, what]) => what);
  if (missing.length) return `Add ${new Intl.ListFormat("en-GB").format(missing)}.`;
}
