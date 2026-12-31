"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { confirmApp, signOut, type SetupState } from "../account-actions";
import { Field } from "../_components/field";
import { Submit, Swap, useErrors, useSend } from "../_components/motion";
import { toast } from "../_components/toast";
import { Done, Go } from "../_components/ui";

// A plain link with the file inside it, so nothing has to be fetched and the codes go nowhere else.
function KeepCodes({ codes }: { codes: string[] }) {
  const [done, setDone] = useState(false);
  const text = `Try To Complaint recovery codes\r\nEach one signs you in once, together with your password.\r\n\r\n${codes.join("\r\n")}\r\n`;
  const copy = () => navigator.clipboard?.writeText(codes.join("\n")).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => toast("Your browser blocked copying the codes"));
  return (
    <div className="d-keep">
      <button type="button" className="d-btn" onClick={copy}>{done ? <Check size={18} weight="bold" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}<Swap text={done ? "Copied" : "Copy"} /></button>
      <a className="d-btn" download="try-to-complaint-recovery-codes.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}><DownloadSimple size={18} aria-hidden="true" />Download</a>
      <span role="status" className="d-sr">{done ? "Codes copied" : ""}</span>
    </div>
  );
}

export function SetupForm({ qr, secret }: { qr?: string; secret?: string }) {
  const [s, action, pending] = useActionState<SetupState, FormData>(confirmApp, {});
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s, Boolean(s.error));
  const { props, err } = useSend(form, s, action);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (s.codes) head.current?.focus(); }, [s.codes]);

  if (s.codes || !qr) {
    return (
      <div className="d-section d-arrive">
        <Done />
        <h1 className="d-title-h1" ref={head} tabIndex={-1}>{s.codes ? "Save your recovery codes" : "Two-step sign-in is on"}</h1>
        {s.codes && (
          <>
            <p>If you lose your phone, one of these signs you in. Each works once. <strong>You won&apos;t see them again.</strong></p>
            <ul className="d-fill d-codes">{s.codes.map((c) => <li key={c} className="d-mono">{c}</li>)}</ul>
            <KeepCodes codes={s.codes} />
          </>
        )}
        <Link href="/home" className="d-btn d-btn-primary">{s.codes ? "I saved them, continue" : "Go to the feed"}<Go /></Link>
      </div>
    );
  }
  return (
    <div className="d-section">
      <div>
        <h1 className="d-title-h1">Connect an authenticator app</h1>
        <p className="d-muted">Scan this with Google Authenticator, Microsoft Authenticator or a similar app.</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the server for this one person, nothing to optimise */}
      <img src={qr} width={220} height={220} alt="QR code for your authenticator app" className="d-qr" />
      <details className="d-manual"><summary>Can&apos;t scan it?</summary><p className="d-help">Type this key into the app instead:</p><p className="d-mono">{secret}</p></details>
      <form ref={form} {...props} className="d-form">
        <Field label="Code from the app" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} />
        <p role="alert" className="d-err">{err(s.error)}</p>
        <Submit pending={pending} busy="Checking">Confirm</Submit>
      </form>
      <form action={signOut}><button className="d-link">Finish this later</button></form>
    </div>
  );
}
