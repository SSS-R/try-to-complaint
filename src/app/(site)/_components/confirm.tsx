"use client";
import { useId, useRef, useState, useTransition, type RefObject } from "react";
import { LIMITS } from "@/domain/validate";
import { shake, Submit } from "./motion";
import { failed } from "./util";

type Run = (note: string) => Promise<string | null>;
type Ask = { title: string; text: string; go: string; run: Run; note?: string };

// A button that asks first.
export function ConfirmButton({ label, className = "d-btn d-btn-sm", ...ask }: Ask & { label: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <ConfirmDialog dialog={dialog} {...ask} />
    </>
  );
}

// The question itself. `note` adds a text box with that label; what is typed goes to `run`.
export function ConfirmDialog({ dialog, title, text, go, run, note }: Ask & { dialog: RefObject<HTMLDialogElement | null> }) {
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const id = useId();
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    start(async () => {
      const error = await run(value).catch(failed);
      if (error) { shake(form.querySelector("textarea") ?? form); return setMsg(error); }
      setValue("");
      dialog.current?.close();
    });
  };
  return (
      <dialog ref={dialog} className="d-dialog" aria-labelledby={`${id}-t`} onClose={() => setMsg("")}>
        <form onSubmit={submit} onInput={() => setMsg("")} className="d-stack">
          <h2 id={`${id}-t`} className="d-h2">{title}</h2>
          <p>{text}</p>
          {note && (
            <div className="d-field">
              <label className="d-label" htmlFor={id}>{note}</label>
              <textarea id={id} className="d-input d-short" maxLength={LIMITS.note} value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
          )}
          <p role="alert" className="d-err">{msg}</p>
          <div className="d-row">
            <button type="button" className="d-btn" onClick={() => dialog.current?.close()}>Cancel</button>
            <Submit pending={pending} busy="Working">{go}</Submit>
          </div>
        </form>
      </dialog>
  );
}

// No question asked: for actions that are easy to undo.
export function RunButton({ label, run, className = "d-btn d-btn-sm" }: { label: string; run: () => Promise<string | null>; className?: string }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={() => start(async () => setMsg((await run().catch(failed)) ?? ""))}>{label}</button>
      <span role="status" className={msg ? "d-note" : "d-sr"}>{msg}</span>
    </>
  );
}
