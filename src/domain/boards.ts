export const STATUSES = ["submitted", "review", "resolved", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  submitted: "Submitted",
  review: "Under review",
  resolved: "Resolved",
  rejected: "Rejected",
};

export const BOARDS = [
  { slug: "facilities", name: "Facilities" },
  { slug: "academics", name: "Academics" },
  { slug: "transport", name: "Transport" },
  { slug: "safety", name: "Safety" },
  { slug: "fees-admin", name: "Fees & Admin" },
  { slug: "cafeteria", name: "Cafeteria" },
  { slug: "it-wifi", name: "IT & Wi-Fi" },
] as const;
export type BoardSlug = (typeof BOARDS)[number]["slug"];
export const BOARD_SLUGS = BOARDS.map((b) => b.slug) as [BoardSlug, ...BoardSlug[]];

export const boardName = (slug: BoardSlug) => BOARDS.find((b) => b.slug === slug)!.name;

// Who an admin's reply can speak for, next to "Admin" alone. One per board.
export const OFFICE: Record<BoardSlug, string> = {
  facilities: "the facilities office",
  academics: "the academic office",
  transport: "the transport office",
  safety: "campus security",
  "fees-admin": "the accounts office",
  cafeteria: "the cafeteria",
  "it-wifi": "the IT office",
};

export const REPORT_REASONS = ["names", "abuse", "spam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REASON_LABEL: Record<ReportReason, string> = {
  names: "Names or identifies someone",
  abuse: "Abusive or threatening",
  spam: "Spam or not a complaint",
  other: "Something else",
};

export const AUDIT_ACTIONS = ["status", "reply", "hide", "restore", "dismiss", "disable", "enable", "role", "rotate", "vote", "answer"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// What each key is for. The names are also stored in the database.
export const KEY_PURPOSES = ["details", "content", "seal", "lookup"] as const;
export type KeyPurpose = (typeof KEY_PURPOSES)[number];
