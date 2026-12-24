import type { Status } from "@/mock/data";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-11T08:12:00" -> "11 Dec 2026" (no locale, so server and client agree). */
export function fmt(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

export const KEY: Record<Status, string> = { submitted: "A", review: "B", resolved: "C", rejected: "C" };
