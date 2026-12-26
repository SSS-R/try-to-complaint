"use client";
import { useState, useTransition, type RefObject } from "react";
import { withdraw } from "../actions";
import { Submit } from "./motion";
import { FAILED } from "./util";

export function WithdrawDialog({ id, dialog }: { id: number; dialog: RefObject<HTMLDialogElement | null> }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <dialog ref={dialog} className="d-dialog" aria-labelledby={`w-${id}`} onClose={() => setMsg("")}>
      <h2 id={`w-${id}`} className="d-h2">Withdraw complaint #{id}?</h2>
      <p>It is deleted for good, along with its replies and Me toos.</p>
      <p role="alert" className="d-err">{msg}</p>
      <div className="d-row">
        <button type="button" className="d-btn" autoFocus onClick={() => dialog.current?.close()}>Keep it</button>
        <Submit type="button" pending={pending} busy="Withdrawing" onClick={() => start(async () => setMsg((await withdraw(id).catch((e) => { if (e?.digest?.startsWith("NEXT_")) throw e; return FAILED; })) ?? ""))}>
          Withdraw
        </Submit>
      </div>
    </dialog>
  );
}
