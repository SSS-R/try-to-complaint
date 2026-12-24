import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, SealCheck, ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import { STATUS_LABEL, boardName, getComplaint, type Reply } from "@/mock/data";
import { Shell } from "../../shell";
import { StatusLabel, STATUS_ICON, fmtDate } from "../../ui";
import { MeToo, StoredToggle } from "../../client";

function ReplyItem({ r }: { r: Reply }) {
  return (
    <div className={`reply${r.official ? " official" : ""}`}>
      {r.official && <span className="official-tag"><SealCheck size={18} weight="fill" aria-hidden /> Official response</span>}
      <p>{r.body}</p>
      <span className="tag">{fmtDate(r.at)}</span>
      {r.replies?.length ? <div className="sub">{r.replies.map((x) => <ReplyItem key={x.id} r={x} />)}</div> : null}
    </div>
  );
}

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getComplaint(id);
  if (!c) notFound();
  const bad = !c.stored.macValid;
  return (
    <Shell>
      <Link href="/c/home" className="link" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <ArrowLeft size={16} aria-hidden /> My complaints
      </Link>
      <div className="detail">
        <div className="detail-main">
          <div className="claim">
            <h1 style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)" }}>{bad ? `Complaint ${c.plate}` : c.title}</h1>
            <div className="meta">
              <StatusLabel status={c.status} />
              <span>{boardName(c.board)}</span>
              <span className="mono">#{c.plate}</span>
              <span>{fmtDate(c.createdAt)}</span>
            </div>
          </div>

          {bad ? (
            <div className="withheld" role="alert">
              <ShieldWarning size={28} weight="bold" aria-hidden />
              <h2>Integrity check failed. This record was changed outside the app.</h2>
              <p>The title and text are withheld because they cannot be trusted. Open the stored record to see the failed check.</p>
            </div>
          ) : (
            <p className="prose">{c.body}</p>
          )}

          <MeToo count={c.meToo} />

          <section className="group" aria-labelledby="tl-h">
            <h2 id="tl-h" style={{ fontSize: "1.25rem" }}>Status timeline</h2>
            <ol className="tl">
              {c.timeline.map((e, i) => {
                const Icon = STATUS_ICON[e.status];
                return (
                  <li key={i}>
                    <span className="ico"><Icon size={16} aria-hidden /></span>
                    <div>
                      <b>{STATUS_LABEL[e.status]}</b> <span className="tag">{fmtDate(e.at)}</span>
                      {e.note && <p className="muted">{e.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="group" aria-labelledby="rp-h">
            <h2 id="rp-h" style={{ fontSize: "1.25rem" }}>Replies</h2>
            {c.replies.length ? <div className="replies">{c.replies.map((r) => <ReplyItem key={r.id} r={r} />)}</div> : <p className="muted">No replies yet.</p>}
          </section>
        </div>

        <aside className="group" aria-label="Stored record">
          <h2 style={{ fontSize: "1.25rem" }}>What the database holds</h2>
          <StoredToggle record={c.stored} startOpen={bad} />
          <p className="sample">Sample data. This complaint is invented.</p>
        </aside>
      </div>
    </Shell>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
