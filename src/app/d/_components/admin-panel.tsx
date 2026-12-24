"use client";
import { useState, useTransition } from "react";
import { STATUSES, STATUS_LABEL, type Status } from "@/domain/boards";
import { LIMITS } from "@/domain/validate";
import { saveStatus } from "../admin/actions";
import { HideButton } from "./hide";
import { FAILED } from "./util";

// On the complaint page, for admins only. The server checks the role again on every press.
export function AdminPanel({ id, status, hidden }: { id: number; status: Status; hidden: boolean }) {
  const next = STATUSES.filter((s) => s !== status && s !== "submitted");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    start(async () => {
      const error = await saveStatus(id, status, String(f.get("to")), String(f.get("note"))).catch(() => FAILED);
      setMsg(error ?? "Status updated.");
      if (!error) form.reset();
    });
  };
  return (
    <section className="d-panel" aria-labelledby="ad-h">
      <div className="d-panel-h"><h2 id="ad-h" className="d-ph2">Admin</h2><HideButton cid={id} hidden={hidden} /></div>
      <form className="d-form" onSubmit={submit}>
        <div className="d-field">
          <label className="d-label" htmlFor="to">Change status to</label>
          <select key={status} id="to" name="to" className="d-input">{next.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        </div>
        <div className="d-field">
          <label className="d-label" htmlFor="note">Note</label>
          <textarea id="note" name="note" className="d-input d-short" maxLength={LIMITS.note} aria-describedby="note-h" />
          <p id="note-h" className="d-help">Shown to everyone in the status history. Needed when you reject.</p>
        </div>
        <div className="d-row">
          <button className="d-btn d-btn-primary" disabled={pending}>{pending ? "Saving" : "Save status"}</button>
          <span role="status" className="d-note">{msg}</span>
        </div>
      </form>
    </section>
  );
}
