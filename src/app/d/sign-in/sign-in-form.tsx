"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signInFirst, signInSecond, signOut, type SignInState } from "../account-actions";
import { Field } from "../_components/field";

export function PasswordForm() {
  const [s, action, pending] = useActionState<SignInState, FormData>(signInFirst, { username: "" });
  return (
    <div className="d-card d-pad d-section" style={{ gap: 18 }}>
      <div>
        <h1 className="d-title-h1">Sign in</h1>
        <p className="d-muted">Step 1 of 2: your username and password.</p>
      </div>
      <form action={action} className="d-form" noValidate>
        <Field label="Username" name="username" defaultValue={s.username} autoComplete="username" autoCapitalize="none" spellCheck={false} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <p role="alert" className="d-err">{s.error}</p>
        <button className="d-btn d-btn-primary" disabled={pending}>{pending ? "Checking" : "Continue"}</button>
      </form>
      <p className="d-note">New here? <Link href="/d/sign-up" className="d-link">Create an account</Link></p>
    </div>
  );
}

export function CodeForm() {
  const [s, action, pending] = useActionState<{ error?: string }, FormData>(signInSecond, {});
  const [recovery, setRecovery] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector("input")?.focus(); }, [recovery, s]);
  return (
    <div className="d-card d-pad d-section" style={{ gap: 18 }}>
      <div>
        <h1 className="d-title-h1">{recovery ? "Use a recovery code" : "Enter your code"}</h1>
        <p className="d-muted">Step 2 of 2: confirm it is you.</p>
      </div>
      <form ref={form} action={action} className="d-form" noValidate>
        {recovery
          ? <Field key="r" label="Recovery code" name="code" className="d-mono" autoComplete="off" maxLength={14} help="Each recovery code works once." />
          : <Field key="a" label="Authenticator code" name="code" className="d-mono" inputMode="numeric" autoComplete="one-time-code" maxLength={7} help="Open your authenticator app and type the 6 digits." />}
        <p role="alert" className="d-err">{s.error}</p>
        <button className="d-btn d-btn-primary" disabled={pending}>{pending ? "Checking" : "Sign in"}</button>
      </form>
      <div className="d-row">
        <button type="button" className="d-link" onClick={() => setRecovery(!recovery)}>{recovery ? "Use the authenticator app" : "Use a recovery code"}</button>
        <form action={signOut}><button className="d-link">Start again</button></form>
      </div>
    </div>
  );
}
