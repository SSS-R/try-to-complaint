import { notFound } from "next/navigation";
import { SealCheck, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { STATUS_LABEL, boardName, getComplaint, type Reply, type Status } from "@/mock/data";
import Apparatus from "../../../_components/Apparatus";
import MeToo from "../../../_components/MeToo";
import StatusKey from "../../../_components/StatusKey";
import { fmt } from "../../../_lib";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const c = getComplaint((await params).id);
  return { title: c ? `No. ${c.plate} | Try To Complaint` : "Not found" };
}

function Replies({ list }: { list: Reply[] }) {
  return (
    <ul className="replies">
      {list.map((r) => (
        <li key={r.id}>
          <div className={`reply ${r.official ? "official" : ""}`}>
            <p className="by sc">
              {r.official && <SealCheck size={18} aria-hidden="true" />}
              {r.official ? "Official response" : "Student"}
              <span className="soft">{fmt(r.at)}</span>
            </p>
            <p className="measure">{r.body}</p>
            {r.replies && <Replies list={r.replies} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const c = getComplaint((await params).id);
  if (!c) notFound();

  const ev = (s: Status) => c.timeline.find((e) => e.status === s);
  const final = c.timeline.find((e) => e.status === "resolved" || e.status === "rejected");
  const steps = [
    { k: "A", label: STATUS_LABEL.submitted, e: ev("submitted") },
    { k: "B", label: STATUS_LABEL.review, e: ev("review") },
    { k: "C", label: final ? STATUS_LABEL[final.status] : "Resolved or rejected", e: final },
  ];
  const bad = !c.stored.macValid;

  return (
    <article className="folio">
      <header className="col1 head">
        <p className="sc soft">No. {c.plate}</p>
        <h1 className="measure">{bad ? `Complaint ${c.plate}` : c.title}</h1>
        <div className="rmeta">
          <StatusKey status={c.status} />
          <span className="sc">{boardName(c.board)}</span>
          <span className="sc">{fmt(c.createdAt)}</span>
        </div>
        <p className="sc soft">Sample data</p>
      </header>

      <div className="col1 r2 passage keyed-p stack">
        {bad ? (
          <>
            <div className="notice" role="alert">
              <WarningCircle size={24} aria-hidden="true" />
              <p><strong style={{ fontWeight: 400, fontStyle: "italic" }}>Integrity check failed.</strong> This record was changed outside the app.</p>
            </div>
            <p className="spent" aria-label="Content withheld"><span className="sc">Content withheld</span></p>
          </>
        ) : (
          <p className="measure">{c.body}<span className="key" aria-hidden="true">a</span></p>
        )}
        <div className="actions"><MeToo count={c.meToo} /></div>
      </div>

      <Apparatus record={c.stored} className="col2" title="Vault inspector" />

      <section className="col1" aria-labelledby="tl">
        <h2 id="tl" style={{ fontSize: "1.75rem" }}>Timeline</h2>
        <ol className="rail">
          {steps.map((s) => (
            <li key={s.k} className={s.e ? "" : "todo"}>
              <span className={`key s-${s.e && s.k === "C" ? final!.status : ""} ${s.e ? "on" : ""}`} aria-hidden="true">{s.k}</span>
              <div>
                <p className={s.e ? "sc" : "sc soft"}>{s.label}</p>
                <p className="when">{s.e ? fmt(s.e.at) : "Not yet"}</p>
                {s.e?.note && <p className="measure">{s.e.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="col1" aria-labelledby="rp">
        <h2 id="rp" style={{ fontSize: "1.75rem", marginBottom: "1rem" }}>Replies</h2>
        {c.replies.length ? <Replies list={c.replies} /> : <p className="soft">No replies yet.</p>}
      </section>
    </article>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
