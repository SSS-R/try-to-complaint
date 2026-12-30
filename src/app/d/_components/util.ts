import { BOARDS } from "@/domain/boards";
import type { Sort } from "@/domain/complaints";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fullDate(iso: string, withTime = true) {
  const d = new Date(iso);
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  if (!withTime) return day;
  const h = d.getHours();
  return `${day}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

type Tree = { replies?: Tree[] };
export const countReplies = (rs: Tree[]): number => rs.reduce((n, r) => n + 1 + countReplies(r.replies ?? []), 0);

// Counts read as English: "1 reply", "3 replies".
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const FAILED = "That didn't go through. Check your connection and try again.";
// For the catch of a server action. Next.js reports a redirect as an error, and that one has to go through.
export function failed(e: unknown) {
  if (String((e as { digest?: unknown } | null)?.digest).startsWith("NEXT_")) throw e;
  return FAILED;
}

export const SORTS: { key: Sort; label: string }[] = [
  { key: "hot", label: "Hot" },
  { key: "new", label: "New" },
  { key: "resolved", label: "Resolved" },
];

export const FEED_SORTS: { key: Sort; label: string }[] = [
  { key: "hot", label: "Hot" },
  { key: "new", label: "New" },
];

export const parseBoard = (v?: string) => BOARDS.find((b) => b.slug === v)?.slug;
export const parseSort = (v?: string): Sort => SORTS.find((s) => s.key === v)?.key ?? "hot";

export function homeHref({ board, sort, mine, q, n }: { board?: string; sort?: Sort; mine?: boolean; q?: string; n?: number }) {
  const p = new URLSearchParams();
  if (board) p.set("board", board);
  if (mine) p.set("mine", "1");
  if (q) p.set("q", q);
  if (sort && sort !== "hot") p.set("sort", sort);
  if (n) p.set("n", String(n));
  const s = p.toString();
  return s ? `/d/home?${s}` : "/d/home";
}
