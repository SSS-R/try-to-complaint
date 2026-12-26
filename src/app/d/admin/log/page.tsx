import Link from "next/link";
import { requireAdmin } from "@/auth/current-user";
import { getLog } from "@/domain/admin";
import type { AuditAction } from "@/domain/boards";
import { shortAgo, shortDate } from "@/domain/time";
import { parseId } from "@/domain/validate";
import { AdminShell, Empty } from "../../_components/admin-shell";

const PAGE = 50;
const DID: Record<AuditAction, string> = {
  status: "changed the status of", reply: "answered", hide: "hid", restore: "restored", dismiss: "dismissed reports on",
  disable: "disabled", enable: "enabled", role: "changed the role of", rotate: "rotated a key",
  vote: "voted on", answer: "answered the suggestion to become an admin",
};

export default async function Log(props: PageProps<"/d/admin/log">) {
  const sp = await props.searchParams;
  await requireAdmin();
  const lines = await getLog(parseId(sp.before) ?? undefined, PAGE + 1);
  const now = new Date();
  return (
    <AdminShell tab="log" title="Activity log">
      <p className="d-muted">Everything admins do is kept here.</p>
      {lines.length ? (
        <ol className="d-log">
          {lines.slice(0, PAGE).map((l) => (
            <li key={l.id}>
              <p>
                <strong>{l.admin}</strong> {DID[l.action]}{" "}
                {l.user ? <strong>{l.user}</strong> : l.complaintId && <Link href={`/d/c/${l.complaintId}${l.replyId ? `#r${l.replyId}` : ""}`} className="d-lnk">{l.replyId && l.action !== "reply" ? "a reply on " : ""}#{l.complaintId}</Link>}
              </p>
              {l.detail && <p className="d-muted">{l.detail}</p>}
              <time className="d-note" dateTime={l.at.toISOString()}>{shortDate(l.at)}, {shortAgo(l.at, now)}</time>
            </li>
          ))}
        </ol>
      ) : <Empty title="Nothing yet" text="Status changes, hidden posts and account changes will be listed here." />}
      {lines.length > PAGE && <Link href={`/d/admin/log?before=${lines[PAGE - 1].id}`} className="d-btn">Older</Link>}
    </AdminShell>
  );
}

export const instant = false;
