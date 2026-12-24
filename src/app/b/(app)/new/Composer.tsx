"use client";
import { useState } from "react";
import Link from "next/link";
import { LockKey } from "@phosphor-icons/react/dist/ssr";
import { BOARDS, COMPLAINTS } from "@/mock/data";
import Field from "../../_components/Field";
import StatusKey from "../../_components/StatusKey";

type Errors = Record<string, string>;
const REF = "1251";

export default function Composer() {
  const [err, setErr] = useState<Errors>({});
  const [sealed, setSealed] = useState(false);
  const rec = COMPLAINTS[0].stored;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const x: Errors = {};
    if (!f.get("board")) x.board = "Choose a board.";
    if (!String(f.get("title") ?? "").trim()) x.title = "Give the complaint a title.";
    if (!String(f.get("body") ?? "").trim()) x.body = "Write what happened.";
    setErr(x);
    if (!Object.keys(x).length) setSealed(true);
  }

  if (sealed) {
    return (
      <div className="stack measure" aria-live="polite">
        <h1>Complaint sealed</h1>
        <div className="seal">
          <p className="sc">Reference</p>
          <p className="big">No. {REF}</p>
          <p>Keep this number. It is the only identity this complaint has.</p>
        </div>
        <p className="sc soft">Status</p>
        <StatusKey status="submitted" />
        <div className="app" style={{ borderBlock: "1px solid var(--ink)" }}>
          <p className="sc">What was stored</p>
          <dl>
            <div><dt>Algorithm</dt><dd>{rec.algorithm}</dd></div>
            <div><dt>Key version</dt><dd>{rec.keyVersion}</dd></div>
            <div><dt>Author</dt><dd>Not stored</dd></div>
          </dl>
        </div>
        <p className="sc soft">Sample data. Nothing was sent anywhere.</p>
        <div className="actions">
          <Link href="/b/home" className="btn btn-primary">Back to home</Link>
          <button type="button" className="linkbtn" onClick={() => setSealed(false)}>Write another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="folio">
      <div className="col1 head">
        <h1>New complaint</h1>
      </div>
      <aside className="app note col2">
        <p className="sc app-h"><LockKey size={20} aria-hidden="true" />Who can see this</p>
        <p>Nobody can tell who wrote it. We store no author with a complaint, and admins cannot see one either.</p>
        <p className="soft">The text is sealed with EC-ElGamal on P-256 before it is stored.</p>
      </aside>
      <form onSubmit={submit} noValidate className="col1 r2" style={{ maxWidth: "36rem" }}>
        <Field id="board" label="Board" error={err.board}>
          <select id="board" name="board" className="ctl" defaultValue="" aria-invalid={!!err.board} aria-describedby="board-e">
            <option value="" disabled>Choose a board</option>
            {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </Field>
        <Field id="title" label="Title" error={err.title}>
          <input id="title" name="title" className="ctl" aria-invalid={!!err.title} aria-describedby="title-e" />
        </Field>
        <Field
          id="body"
          label="What happened"
          hint={<span lang="bn">বাংলা বা English, যেকোনো ভাষায় লিখুন</span>}
          error={err.body}
        >
          <textarea id="body" name="body" className="ctl" aria-invalid={!!err.body} aria-describedby="body-h body-e" />
        </Field>
        <div className="actions" style={{ marginTop: "2rem" }}>
          <button type="submit" className="btn btn-primary">Submit complaint</button>
          <Link href="/b/home">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
