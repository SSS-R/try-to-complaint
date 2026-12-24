import type { ReactNode } from "react";
import { Segmented } from "./controls";
import { Shell } from "./shell";

const TABS = [
  { key: "queue", label: "Queue", href: "/d/admin" },
  { key: "reports", label: "Reports", href: "/d/admin/reports" },
  { key: "users", label: "Users", href: "/d/admin/users" },
  { key: "keys", label: "Keys", href: "/d/admin/keys" },
  { key: "log", label: "Log", href: "/d/admin/log" },
];

export function AdminShell({ tab, title, children }: { tab: string; title: string; children: ReactNode }) {
  return (
    <Shell nav="admin">
      <h1 className="d-feedtitle">{title}</h1>
      <Segmented label="Admin pages" active={tab} items={TABS} />
      {children}
    </Shell>
  );
}

export const Empty = ({ title, text }: { title: string; text: string }) => (
  <div className="d-empty"><h2 className="d-h2">{title}</h2><p className="d-muted">{text}</p></div>
);
