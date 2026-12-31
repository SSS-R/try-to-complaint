// Phone-style relative time: 14m, 14h, 2d, 3w, 2mo.
export function shortAgo(at: string | Date, now: Date) {
  const m = Math.max(0, Math.round((now.getTime() - new Date(at).getTime()) / 60000));
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  const d = Math.floor(m / 1440);
  return d < 7 ? `${d}d` : d < 30 ? `${Math.floor(d / 7)}w` : `${Math.floor(d / 30)}mo`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Dhaka is UTC+6 all year, so the date is the same on noah (UTC) and in every browser.
export function shortDate(at: string | Date) {
  const d = new Date(new Date(at).getTime() + 6 * 3600_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

// 8 Jan, 3:05 pm, in Dhaka.
export function shortTime(at: string | Date) {
  const d = new Date(new Date(at).getTime() + 6 * 3600_000), h = d.getUTCHours();
  return `${shortDate(at)}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
