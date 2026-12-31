import { type AnyPgColumn, boolean, index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, unique, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { AUDIT_ACTIONS, BOARD_SLUGS, KEY_PURPOSES, REPORT_REASONS, STATUSES } from "../domain/boards.ts";

export const board = pgEnum("board", BOARD_SLUGS);
export const status = pgEnum("status", STATUSES);
export const role = pgEnum("role", ["student", "admin"]);
export const reportReason = pgEnum("report_reason", REPORT_REASONS);
export const reportOutcome = pgEnum("report_outcome", ["hidden", "dismissed"]);
export const auditAction = pgEnum("audit_action", AUDIT_ACTIONS);
export const keyPurpose = pgEnum("key_purpose", KEY_PURPOSES);
export const keyStatus = pgEnum("key_status", ["active", "retiring", "retired"]);
export const motionKind = pgEnum("motion_kind", ["add", "remove"]);
export const motionOutcome = pgEnum("motion_outcome", ["passed", "declined"]);
export const sessionStage = pgEnum("session_stage", ["setup", "code", "full"]);

const at = (name: string) => timestamp(name, { withTimezone: true });

// Comments: RSA and ECC = encrypted, as "v<key version>.<ciphertext>". mac = HMAC over the whole row.
// Which columns are encrypted is decided in src/db/sealed.ts, and only that file writes these tables.
const mac = () => text().notNull().default("");

export const users = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  username: text().notNull(), // RSA
  usernameHash: text("username_hash").notNull().unique(), // HMAC, to find an account and keep names unique
  email: text().notNull(), // RSA
  emailHash: text("email_hash").notNull().unique(), // a stand-in until the address is confirmed
  emailAt: at("email_at"), // when the address was confirmed with an emailed code
  phone: text().notNull(), // RSA
  department: text().notNull(), // RSA
  password: text().notNull(), // iterations.salt.verifier, PBKDF2
  authorSecret: text("author_secret").notNull(), // ECC, opens only with a key made from the password
  totp: text().notNull(), // RSA
  totpAt: at("totp_at"), // when the authenticator app was confirmed
  totpStep: integer("totp_step").notNull().default(0), // last code used, so a code works once
  role: role().notNull().default("student"),
  inboxSeenAt: at("inbox_seen_at").notNull().defaultNow(),
  createdAt: at("created_at").notNull().defaultNow(),
  disabledAt: at("disabled_at"),
  mac: mac(),
});

export const recoveryCodes = pgTable("recovery_codes", {
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  hash: text().notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.hash] })]);

export const sessions = pgTable("sessions", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  tokenHash: text("token_hash").notNull().unique(), // SHA-256. The token itself is only in the cookie.
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  stage: sessionStage().notNull(),
  authorSecret: text("author_secret").notNull(), // ECC, opens only with a key made from the token
  createdAt: at("created_at").notNull().defaultNow(),
  seenAt: at("seen_at").notNull().defaultNow(),
  mac: mac(), // so nobody can point a session at someone else or skip the code by editing the row
}, (t) => [index().on(t.userId)]);

// Failed sign-ins. The key is an HMAC of the username or address, so this table names nobody.
export const throttle = pgTable("throttle", {
  key: text().primaryKey(),
  count: integer().notNull(),
  until: at("until").notNull(),
});

// Private parts are encrypted under the master key, which is never in the database.
export const keys = pgTable("keys", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  purpose: keyPurpose().notNull(),
  version: integer().notNull(),
  status: keyStatus().notNull(),
  publicKey: text("public_key"), // none for HMAC keys
  wrapped: text().notNull(), // RSA under the master key
  fingerprint: text().notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
  mac: text().notNull(), // under the master key, so nobody can slip in a key of their own
}, (t) => [unique().on(t.purpose, t.version), uniqueIndex("keys_one_active").on(t.purpose).where(sql`status = 'active'`)]);

// The id is the public complaint number. New ones start after the sample data.
export const complaints = pgTable("complaints", {
  id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1251 }),
  authorTag: text("author_tag").notNull(), // see src/auth/author.ts: different on every post, names nobody
  board: board().notNull(),
  title: text().notNull(), // ECC
  body: text().notNull(), // ECC
  status: status().notNull().default("submitted"),
  createdAt: at("created_at").notNull().defaultNow(),
  editedAt: at("edited_at"),
  hiddenAt: at("hidden_at"),
  hiddenReason: text("hidden_reason"), // ECC
  mac: mac(),
}, (t) => [index().on(t.board)]);

export const statusEvents = pgTable("status_events", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  complaintId: integer("complaint_id").notNull().references(() => complaints.id, { onDelete: "cascade" }),
  status: status().notNull(),
  note: text(), // ECC
  at: at("at").notNull().defaultNow(),
  mac: mac(),
}, (t) => [index().on(t.complaintId)]);

export const replies = pgTable("replies", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  complaintId: integer("complaint_id").notNull().references(() => complaints.id, { onDelete: "cascade" }),
  parentId: integer("parent_id").references((): AnyPgColumn => replies.id, { onDelete: "cascade" }),
  depth: smallint().notNull().default(0),
  authorTag: text("author_tag").notNull(),
  official: boolean().notNull().default(false),
  source: board(), // the office an admin is passing an answer on for
  body: text().notNull(), // ECC
  createdAt: at("created_at").notNull().defaultNow(),
  hiddenAt: at("hidden_at"),
  mac: mac(),
}, (t) => [index().on(t.complaintId), index().on(t.parentId)]);

// The primary key is what makes "Me too" once per student: the same student always gets the same tag on the same post.
export const meToo = pgTable("me_too", {
  complaintId: integer("complaint_id").notNull().references(() => complaints.id, { onDelete: "cascade" }),
  tag: text().notNull(),
}, (t) => [primaryKey({ columns: [t.complaintId, t.tag] })]);

// reply_id null = the complaint itself was reported. The unique rule is one report per student per target.
export const reports = pgTable("reports", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  complaintId: integer("complaint_id").notNull().references(() => complaints.id, { onDelete: "cascade" }),
  replyId: integer("reply_id").references(() => replies.id, { onDelete: "cascade" }),
  tag: text().notNull(),
  reason: reportReason().notNull(),
  note: text(), // ECC
  createdAt: at("created_at").notNull().defaultNow(),
  resolvedAt: at("resolved_at"),
  outcome: reportOutcome(),
  mac: mac(),
}, (t) => [unique().on(t.complaintId, t.replyId, t.tag).nullsNotDistinct(), index().on(t.resolvedAt)]);

// What admins did. complaint_id and reply_id are plain numbers so a line survives a withdrawn post.
export const auditLog = pgTable("audit_log", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  adminId: integer("admin_id").notNull().references(() => users.id),
  action: auditAction().notNull(),
  complaintId: integer("complaint_id"),
  replyId: integer("reply_id"),
  userId: integer("user_id").references(() => users.id),
  detail: text(), // ECC
  at: at("at").notNull().defaultNow(),
  mac: mac(),
});

// A vote on making someone an admin (add) or taking it away (remove). Rules in src/domain/votes.ts.
export const motions = pgTable("motions", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").notNull().references(() => users.id),
  kind: motionKind().notNull(),
  acceptedAt: at("accepted_at"), // when the person agreed to become an admin
  closesAt: at("closes_at").notNull(),
  outcome: motionOutcome(), // null = still open, or closed because time ran out
  mac: mac(),
});

export const votes = pgTable("votes", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  motionId: integer("motion_id").notNull().references(() => motions.id),
  adminId: integer("admin_id").notNull().references(() => users.id),
  yes: boolean().notNull(),
  mac: mac(),
}, (t) => [unique().on(t.motionId, t.adminId)]);
