"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { confirmApp, signOut, type SetupState } from "../account-actions";
import { Field } from "../_components/field";
import { Submit, useErrors } from "../_components/motion";
import { Done, Go } from "../_components/ui";

export function SetupForm({ qr, secret }: { qr?: string; secret?: string }) {
  const [s, action, pending] = useActionState<SetupState, FormData>(confirmApp, {});
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s, Boolean(s.error));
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
          </>
        )}
        <Link href="/d/home" className="d-btn d-btn-primary">{s.codes ? "I saved them, continue" : "Go to the feed"}<Go /></Link>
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
      <form ref={form} action={action} className="d-form" noValidate>
        <Field label="Code from the app" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} />
        <p role="alert" className="d-err">{s.error}</p>
        <Submit pending={pending} busy="Checking">Confirm</Submit>
      </form>
      <form action={signOut}><button className="d-link">Finish this later</button></form>
    </div>
  );
}
