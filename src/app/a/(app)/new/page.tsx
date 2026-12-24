"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, Warning } from "@phosphor-icons/react/dist/ssr";
import { BOARDS, COMPLAINTS } from "@/mock/data";
import { Plate } from "../../plate";

type Errs = { board?: string; title?: string; body?: string };
const NEW_PLATE = "1251";
const rec = COMPLAINTS[0].stored; // sample: same scheme and current key as every new complaint

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="err" role="alert"><Warning size={18} weight="bold" aria-hidden="true" />{msg}</p> : null;
}

export default function New() {
  const [errs, setErrs] = useState<Errs>({});
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (done) heading.current?.focus(); }, [done]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const next: Errs = {};
    if (!d.get("board")) next.board = "Choose the board this belongs to.";
    if (!String(d.get("title")).trim()) next.title = "Give your complaint a short title.";
    if (!String(d.get("body")).trim()) next.body = "Write what happened.";
    setErrs(next);
    if (Object.keys(next).length) {
      setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="sealed">
        <h1 ref={heading} tabIndex={-1} className="disp h1">Sealed. Your plate is ready.</h1>
        <Plate plate={NEW_PLATE} status="submitted" size="hero" paint />
        <p className="prose">Keep this number. It is the only way to find your complaint again, and it is not tied to your name.</p>
        <div className="panel">
          <h2 className="disp h3">What was stored</h2>
          <dl className="kv" style={{ marginTop: "1rem" }}>
            <div><dt>Status</dt><dd>Submitted</dd></div>
            <div><dt>Algorithm</dt><dd>{rec.algorithm}</dd></div>
            <div><dt>Key version</dt><dd>v{rec.keyVersion}</dd></div>
          </dl>
        </div>
        <p className="note">Sample data. Nothing was sent or saved.</p>
        <div className="actions">
          <Link href="/a/home" className="btn btn--primary">Back to home</Link>
          <button type="button" className="btn btn--ghost" onClick={() => setDone(false)}>File another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="narrow">
      <h1 className="disp h1">File a complaint</h1>
      <div className="panel assure" style={{ margin: "1.5rem 0" }}>
        <ShieldCheck size={32} weight="bold" aria-hidden="true" />
        <p>No name or student ID is attached to this complaint. Its text is sealed with EC-ElGamal (P-256) before it is stored, and it is known only by its plate number.</p>
      </div>
      <form ref={form} onSubmit={submit} noValidate>
        <div className="field">
          <label className="label" htmlFor="board">Board</label>
          <select id="board" name="board" className="input" defaultValue="" aria-invalid={!!errs.board} aria-describedby={errs.board ? "e-board" : undefined}>
            <option value="" disabled>Choose a board</option>
            {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
          <FieldError id="e-board" msg={errs.board} />
        </div>
        <div className="field">
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" className="input" maxLength={120} aria-invalid={!!errs.title} aria-describedby={errs.title ? "e-title" : undefined} />
          <FieldError id="e-title" msg={errs.title} />
        </div>
        <div className="field">
          <label className="label" htmlFor="body">What happened</label>
          <textarea id="body" name="body" className="input" aria-invalid={!!errs.body} aria-describedby={errs.body ? "h-body e-body" : "h-body"} />
          <p id="h-body" className="help">বাংলা বা English, যেকোনো ভাষায় লিখুন. Leave out names you would not want to be traced back to you.</p>
          <FieldError id="e-body" msg={errs.body} />
        </div>
        <button type="submit" className="btn btn--primary btn--block" style={{ marginTop: "1.75rem" }}>Seal and submit</button>
      </form>
    </div>
  );
}
