import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, SealCheck, UsersThree, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import { STATUS_LABEL, boardName, getComplaint, type Reply } from "@/mock/data";
import { fmtDate } from "../../../lib";
import { Plate, StatusTag } from "../../../plate";
import { Vault } from "../../../vault";

function ReplyView({ r }: { r: Reply }) {
  return (
    <li className={`reply${r.official ? " reply--official" : ""}`}>
      {r.official ? <span className="tag tag--official"><SealCheck size={16} weight="bold" aria-hidden="true" />Official response</span> : <span className="note">Student reply</span>}
      <p className="prose">{r.body}</p>
      <span className="note">{fmtDate(r.at)}</span>
      {r.replies?.length ? <ul className="list" style={{ width: "100%" }}>{r.replies.map((x) => <ReplyView key={x.id} r={x} />)}</ul> : null}
    </li>
  );
}

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const c = getComplaint((await params).id);
  if (!c) notFound();
  const bad = !c.stored.macValid;
  return (
    <>
      <p style={{ marginBottom: "1.25rem" }}>
        <Link href="/a/home" className="linkbtn" style={{ display: "inline-flex", gap: ".4rem", alignItems: "center" }}><ArrowLeft size={18} weight="bold" aria-hidden="true" />Back to home</Link>
      </p>
      <div className="dhead">
        <Plate plate={c.plate} status={c.status} size="md" />
        <div style={{ display: "grid", gap: ".75rem" }}>
          <h1 className="disp h1">{bad ? `Complaint ${c.plate}` : c.title}</h1>
          <p className="meta">
            <span>{boardName(c.board)}</span>
            <span>{fmtDate(c.createdAt)}</span>
            <span>{STATUS_LABEL[c.status]}</span>
            <span style={{ display: "inline-flex", gap: ".3rem", alignItems: "center" }}><UsersThree size={16} weight="bold" aria-hidden="true" />Me too {c.meToo}</span>
          </p>
        </div>
      </div>

      {bad ? (
        <section className="block fail" role="alert" aria-labelledby="fail-h">
          <WarningOctagon size={40} weight="bold" aria-hidden="true" />
          <h2 id="fail-h" className="disp h2">Integrity check failed. This record was changed outside the app.</h2>
          <p>The title, text and replies are withheld because they can no longer be trusted. Open the vault below to see the stored record and its MAC.</p>
        </section>
      ) : (
        <section className="block" aria-label="Complaint text">
          <p className="prose">{c.body}</p>
        </section>
      )}

      <section className="block" aria-labelledby="tl">
        <h2 id="tl" className="disp h2">Timeline</h2>
        <ol className="timeline">
          {c.timeline.map((e) => (
            <li key={e.at} data-status={e.status}>
              <StatusTag status={e.status} />
              <span className="note">{fmtDate(e.at)}</span>
              {e.note && <p className="prose">{e.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      {!bad && (
        <section className="block" aria-labelledby="rp">
          <h2 id="rp" className="disp h2">Replies</h2>
          {c.replies.length ? <ul className="list">{c.replies.map((r) => <ReplyView key={r.id} r={r} />)}</ul> : <p className="muted">No replies yet.</p>}
        </section>
      )}

      <section className="block" aria-labelledby="vt">
        <h2 id="vt" className="disp h2">Vault inspector</h2>
        <p className="prose muted">Everything above is shown to you decrypted. Flip the plate to see what the database actually holds.</p>
        <Vault
          record={c.stored}
          front={
            <>
              <Plate plate={c.plate} status={c.status} size="md" />
              <p className="prose">{bad ? "Content withheld. Its stored record fails the integrity check." : "This is the readable side. The server never stores it this way."}</p>
            </>
          }
        />
        <p className="note">Sample data. The ciphertext is invented, not real encryption output.</p>
      </section>
    </>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
