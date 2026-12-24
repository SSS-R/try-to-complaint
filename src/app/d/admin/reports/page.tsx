import Link from "next/link";
import { requireAdmin } from "@/auth/current-user";
import { getHidden, getReports } from "@/domain/admin";
import { REASON_LABEL, REPORT_REASONS } from "@/domain/boards";
import { AdminShell, Empty } from "../../_components/admin-shell";
import { RunButton } from "../../_components/confirm";
import { HideButton } from "../../_components/hide";
import { dismiss } from "../actions";

const where = (t: { complaintId: number; replyId: number | null }) => `/d/c/${t.complaintId}${t.replyId ? `#r${t.replyId}` : ""}`;

export default async function Reports() {
  await requireAdmin();
  const [open, hidden] = await Promise.all([getReports(), getHidden()]);
  return (
    <AdminShell tab="reports" title="Reports">
      {open.length ? (
        <ul className="d-stack">
          {open.map((t) => (
            <li key={where(t)} className="d-panel">
              <p className="d-note">{t.replyId ? "Reply on" : "Complaint"} #{t.complaintId} · first reported {t.ago === "now" ? "just now" : `${t.ago} ago`}</p>
              <div className="d-inset">
                <Link href={where(t)} className="d-lnk">{t.title}</Link>
                <p className="d-excerpt">{t.body}</p>
              </div>
              <p className="d-tags">{REPORT_REASONS.filter((r) => t.reasons[r]).map((r) => <span key={r} className="d-flair">{REASON_LABEL[r]}, {t.reasons[r]}</span>)}</p>
              {t.notes.map((n, i) => <p key={i} className="d-muted">&quot;{n}&quot;</p>)}
              <div className="d-row">
                <HideButton cid={t.complaintId} replyId={t.replyId} hidden={false} className="d-btn d-btn-primary d-btn-sm" />
                <RunButton label="Dismiss reports" run={dismiss.bind(null, t.complaintId, t.replyId)} />
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty title="No open reports" text="When a student reports a complaint or a reply, it shows up here." />}
      {hidden.length > 0 && (
        <section aria-labelledby="hid-h">
          <h2 id="hid-h" className="d-ph2 d-rp-h">Hidden now</h2>
          <ul className="d-stack">
            {hidden.map((t) => (
              <li key={where(t)} className="d-panel">
                <p className="d-note">{t.replyId ? "Reply on" : "Complaint"} #{t.complaintId} · {t.ago}</p>
                <Link href={where(t)} className="d-lnk">{t.title}</Link>
                {t.replyId && <p className="d-excerpt">{t.body}</p>}
                {t.reason && <p className="d-muted">Reason: {t.reason}</p>}
                <div className="d-row"><HideButton cid={t.complaintId} replyId={t.replyId} hidden /></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdminShell>
  );
}

export const instant = false;
