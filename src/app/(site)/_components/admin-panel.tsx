"use client";
import { useId, useRef, useState, useTransition } from "react";
import { STATUSES, STATUS_LABEL, type Status } from "@/domain/boards";
import { LIMITS } from "@/domain/validate";
import { saveStatus } from "../admin/actions";
import { ConfirmDialog } from "./confirm";
import { HideButton } from "./hide";
import { shake, Submit } from "./motion";
import { toast } from "./toast";
import { FAILED } from "./util";

// On the complaint page, for admins only. The server checks the role again on every press.
export function AdminPanel({ id: cid, status, hidden }: { id: number; status: Status; hidden: boolean }) {
  const next = STATUSES.filter((s) => s !== status && s !== "submitted");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState<Status>("resolved");
  const save = async () => {
    const f = new FormData(form.current!);
    const error = await saveStatus(cid, status, String(f.get("to")), String(f.get("note"))).catch(() => FAILED);
    if (error) return error;
    setMsg("");
    toast("Status updated");
    form.current?.reset();
    return null;
  };
  // Resolved and Rejected close the complaint, so those ask first. A missing reason is said right away instead.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), to = f.get("to") as Status;
    if (to === "resolved" || (to === "rejected" && String(f.get("note")).trim())) {
      setMsg("");
      setClosing(to);
      return dialog.current?.showModal();
    }
    start(async () => {
      const error = await save();
      if (error) { setMsg(error); shake(form.current?.querySelector("textarea")); }
    });
  };
  return (
    <section className="d-panel" aria-labelledby="ad-h">
      <div className="d-panel-h"><h2 id="ad-h" className="d-ph2">Admin</h2><HideButton cid={cid} hidden={hidden} /></div>
      <form ref={form} className="d-form" onSubmit={submit} onInput={() => setMsg("")}>
        <div className="d-field">
          <label className="d-label" htmlFor={`${id}-to`}>Change status to</label>
          <select key={status} id={`${id}-to`} name="to" className="d-input">{next.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        </div>
        <div className="d-field">
          <label className="d-label" htmlFor={`${id}-note`}>Note</label>
          <textarea id={`${id}-note`} name="note" className="d-input d-short" maxLength={LIMITS.note} aria-describedby={`${id}-help`} />
          <p id={`${id}-help`} className="d-help">Everyone can read it. Needed when you reject.</p>
        </div>
        <div className="d-row">
          <Submit pending={pending} busy="Saving">Save status</Submit>
          <span role="status" className="d-note">{msg}</span>
        </div>
      </form>
      <ConfirmDialog
        dialog={dialog} run={save} go={closing === "resolved" ? "Mark as resolved" : "Reject it"}
        title={closing === "resolved" ? "Mark this complaint as resolved?" : "Reject this complaint?"}
        text="Everyone sees the new status and your note, and its author is told. You can change the status again later, but the history keeps this step."
      />
    </section>
  );
}
