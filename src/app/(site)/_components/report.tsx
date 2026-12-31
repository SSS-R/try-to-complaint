"use client";
import { useId, useState, useTransition, type RefObject } from "react";
import { REASON_LABEL, REPORT_REASONS } from "@/domain/boards";
import { LIMITS } from "@/domain/validate";
import { sendReport } from "../actions";
import { shake, Submit } from "./motion";
import { Done, Tick } from "./ui";
import { FAILED } from "./util";

export function ReportDialog({ cid, replyId = null, dialog }: { cid: number; replyId?: number | null; dialog: RefObject<HTMLDialogElement | null> }) {
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const id = useId();
  const close = () => dialog.current?.close();
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    start(async () => {
      const error = await sendReport(cid, replyId, String(f.get("reason") ?? ""), String(f.get("note") ?? "")).catch(() => FAILED);
      if (error) { setMsg(error); shake(form.querySelector("fieldset")); }
      else setSent(true);
    });
  };
  return (
    <dialog ref={dialog} className="d-dialog" aria-labelledby={id} onClose={() => setTimeout(() => { setMsg(""); setSent(false); }, 120) /* after it has faded */}>
      {sent ? (
        <div className="d-stack d-arrive">
          <Done />
          <h2 id={id} className="d-h2">Report sent</h2>
          <p role="status">An admin will look at it, without seeing who sent it.</p>
          <div><button type="button" className="d-btn d-btn-primary" onClick={close}>Close</button></div>
        </div>
      ) : (
        <form onSubmit={submit} onInput={() => setMsg("")} className="d-stack">
          <h2 id={id} className="d-h2">Report this {replyId === null ? "complaint" : "reply"}</h2>
          <fieldset className="d-radios">
            <legend className="d-label">What is wrong with it?</legend>
            {REPORT_REASONS.map((r) => <label key={r}><input type="radio" name="reason" value={r} /><Tick />{REASON_LABEL[r]}</label>)}
          </fieldset>
          <div className="d-field">
            <label className="d-label" htmlFor={`${id}-n`}>Details, optional</label>
            <textarea id={`${id}-n`} name="note" className="d-input d-short" maxLength={LIMITS.note} />
          </div>
          <p role="alert" className="d-err">{msg}</p>
          <div className="d-row">
            <button type="button" className="d-btn" onClick={close}>Cancel</button>
            <Submit pending={pending} busy="Sending">Send report</Submit>
          </div>
        </form>
      )}
    </dialog>
  );
}
