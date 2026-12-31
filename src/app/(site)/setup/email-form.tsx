"use client";
import { useActionState, useRef, useState } from "react";
import { confirmAddress, sendCode, type EmailState } from "../account-actions";
import { Field } from "../_components/field";
import { Submit, Swap, useAfter, useErrors, useSend } from "../_components/motion";
import { toast } from "../_components/toast";

export function EmailForm({ email, failed }: { email: string; failed: boolean }) {
  const [checked, check, checking] = useActionState<EmailState, FormData>(confirmAddress, {});
  const [sent, send, sending] = useActionState<EmailState, FormData>(sendCode, {});
  const [other, setOther] = useState(false);
  const [past, setPast] = useState<EmailState>(); // the last check before a code was sent again: its error no longer applies
  const box = useRef<HTMLDivElement>(null);
  useErrors(box, checked, Boolean(checked.error));
  useErrors(box, sent);
  const code = useSend(box, checked, check), address = useSend(box, sent, send);
  useAfter(sent, () => { if (sent.sent) { setOther(false); setPast(checked); toast("Code sent"); } });
  const unsent = failed && !sent.sent;
  const title = other ? "Use another address" : unsent ? "Confirm your email" : "Check your email";
  return (
    <div className="d-section" ref={box}>
      <div>
        <h1 className="d-title-h1"><Swap text={title} /></h1>
        {!other && (unsent
          ? <p role="alert">We couldn&apos;t send a code to <strong>{email}</strong>. Try again in a few minutes.</p>
          : <p className="d-muted">We sent a 6-digit code to <strong>{email}</strong>. It stops working after 90 seconds. Not there? Look in your spam folder.</p>)}
      </div>
      {other ? (
        <form key="address" {...address.props} className="d-form">
          <Field label="University email" name="email" type="email" defaultValue={sent.email ?? email} error={address.err(sent.error)} autoComplete="email" maxLength={90} />
          <Submit pending={sending} busy="Sending">Send code</Submit>
        </form>
      ) : (
        <form key="code" {...code.props} className="d-form">
          <Field label="Code from the email" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} />
          <p role="alert" className="d-err">{checked !== past && code.err(checked.error)}</p>
          <Submit pending={checking} busy="Checking">Confirm</Submit>
        </form>
      )}
      <div className="d-row">
        {!other && <form action={send}><button className="d-link" disabled={sending}>{sending ? "Sending" : "Send it again"}</button></form>}
        <button type="button" className="d-link" onClick={() => setOther(!other)}>{other ? "Back to the code" : "Wrong address?"}</button>
      </div>
      {!other && sent.error && <p role="alert" className="d-err">{sent.error}</p>}
    </div>
  );
}
