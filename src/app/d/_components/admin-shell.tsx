import type { ReactNode } from "react";
import { requireAdmin } from "@/auth/current-user";
import { getOpenVotes } from "@/domain/votes";
import Link from "next/link";
import { Segmented } from "./controls";
import { Shell } from "./shell";
import { Go } from "./ui";
import { plural } from "./util";

const TABS = [
  { key: "queue", label: "Queue", href: "/d/admin" },
  { key: "reports", label: "Reports", href: "/d/admin/reports" },
  { key: "users", label: "Users", href: "/d/admin/users" },
  { key: "keys", label: "Keys", href: "/d/admin/keys" },
  { key: "log", label: "Log", href: "/d/admin/log" },
];

export async function AdminShell({ tab, title, children }: { tab: string; title: string; children: ReactNode }) {
  const mine = (await getOpenVotes(await requireAdmin())).filter((v) => v.mine === "ask").length;
  return (
    <Shell nav="admin">
      <h1 className="d-feedtitle">{title}</h1>
      <Segmented label="Admin pages" active={tab} items={TABS.map((t) => (t.key === "users" && mine ? { ...t, label: `Users (${mine})` } : t))} />
      {mine > 0 && tab !== "users" && <p><Link href="/d/admin/users" className="d-lnk">{plural(mine, "vote needs", "votes need")} your answer<Go /></Link></p>}
      {children}
    </Shell>
  );
}

export const Empty = ({ title, text }: { title: string; text: string }) => (
  <div className="d-empty"><h2 className="d-h2">{title}</h2><p className="d-muted">{text}</p></div>
);
