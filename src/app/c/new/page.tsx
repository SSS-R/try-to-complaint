"use client";
import { useState } from "react";
import Link from "next/link";
import { LockKey, ShieldCheck, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { BOARDS, COMPLAINTS, STATUS_LABEL } from "@/mock/data";
import { Shell } from "../shell";
import { VaultInspector } from "../vault";

export default function New() {
  const [board, setBoard] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n: Record<string, string> = {};
    if (!board) n.board = "Choose a board.";
    if (!title.trim()) n.title = "Add a short title.";
    if (body.trim().length < 20) n.body = "Describe the problem in at least 20 characters.";
    setErrs(n);
    if (!Object.keys(n).length) setDone(true);
  }
  const err = (k: string) =>
    errs[k] ? <p id={`${k}-e`} className="error" role="alert"><WarningCircle size={16} weight="bold" aria-hidden /> {errs[k]}</p> : null;
  const d = (k: string) => (errs[k] ? `${k}-e` : `${k}-h`);

  if (done) {
    const record = { ...COMPLAINTS[0].stored, chunks: COMPLAINTS[0].stored.chunks.slice(0, 2) };
    return (
      <Shell>
        <div className="confirm">
          <div className="confirm-head">
            <span className="mark"><ShieldCheck size={26} weight="bold" aria-hidden /></span>
            <h1 style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)" }}>Sealed and submitted</h1>
            <p className="muted">Keep the reference number. It is the only thing tied to your complaint.</p>
          </div>
          <dl className="facts">
            <div><dt>Reference</dt><dd className="mono">1251</dd></div>
            <div><dt>Status</dt><dd>{STATUS_LABEL.submitted}</dd></div>
          </dl>
          <div className="ground"><VaultInspector record={record} label="Stored record summary" /></div>
          <div className="row">
            <Link href="/c/home" className="btn btn-primary">Back to my complaints</Link>
            <button type="button" className="btn btn-secondary" onClick={() => { setDone(false); setTitle(""); setBody(""); setBoard(""); }}>File another</button>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="page-head">
        <h1>File a complaint</h1>
      </div>
      <form className="form" style={{ maxWidth: "40rem" }} onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="board">Board</label>
          <select id="board" className="input" value={board} onChange={(e) => setBoard(e.target.value)} aria-invalid={!!errs.board} aria-describedby={d("board")}>
            <option value="">Choose a board</option>
            {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
          {err("board") ?? <p id="board-h" className="helper">Pick the area this is about.</p>}
        </div>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errs.title} aria-describedby={d("title")} />
          {err("title") ?? <p id="title-h" className="helper">One line that names the problem.</p>}
        </div>
        <div className="field">
          <label htmlFor="body">Details</label>
          <textarea id="body" className="input bn" value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={!!errs.body} aria-describedby={d("body")} />
          {err("body") ?? <p id="body-h" className="helper bn">বাংলা বা English, যেকোনো ভাষায় লিখুন</p>}
        </div>
        <div className="assure">
          <LockKey size={20} aria-hidden />
          <p>Your name is not attached to this complaint. It is sealed in your browser session and stored only as ciphertext under a reference number.</p>
        </div>
        <button className="btn btn-primary" type="submit" style={{ justifySelf: "start" }}>Seal and submit</button>
      </form>
      <p className="sample">Sample data. Nothing is sent from this form.</p>
    </Shell>
  );
}
