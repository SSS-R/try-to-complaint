"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signInFirst, signInSecond, signOut, type SignInState } from "../account-actions";
import { Field } from "../_components/field";
import { Submit, Swap, useErrors, useSend } from "../_components/motion";

export function PasswordForm({ idle }: { idle: boolean }) {
  const [s, action, pending] = useActionState<SignInState, FormData>(signInFirst, { username: "" });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s, Boolean(s.error));
  const { props, err } = useSend(form, s, action);
  // Next.js keeps earlier pages in the document. Every way of being signed out ends here, so if one of them held something private, load afresh.
  useEffect(() => { if (document.querySelector(".d-app, .d-qr, .d-codes")) location.reload(); }, []);
  return (
    <div className="d-section">
      <div>
        <h1 className="d-title-h1">Sign in</h1>
        {idle && <p role="status">You were signed out after a minute without activity.</p>}
      </div>
      <form ref={form} {...props} className="d-form">
        <Field label="Username" name="username" defaultValue={s.username} autoComplete="username" autoCapitalize="none" spellCheck={false} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <p role="alert" className="d-err">{err(s.error)}</p>
        <Submit pending={pending} busy="Checking">Continue</Submit>
      </form>
      <p className="d-note">New here? <Link href="/sign-up" className="d-link">Create an account</Link></p>
    </div>
  );
}

export function CodeForm() {
  const [s, action, pending] = useActionState<{ error?: string }, FormData>(signInSecond, {});
  const [recovery, setRecovery] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector("input")?.focus(); }, [recovery, s]);
  useErrors(form, s, Boolean(s.error));
  const { props, err } = useSend(form, s, action);
  return (
    <div className="d-section">
      <h1 className="d-title-h1"><Swap text={recovery ? "Use a recovery code" : "Enter your code"} /></h1>
      <form ref={form} {...props} className="d-form">
        {recovery
          ? <Field key="r" label="Recovery code" name="code" autoComplete="off" maxLength={14} help="Each one works once." />
          : <Field key="a" label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} help="The 6 digits in your authenticator app." />}
        <p role="alert" className="d-err">{err(s.error)}</p>
        <Submit pending={pending} busy="Checking">Sign in</Submit>
      </form>
      <div className="d-row">
        <button type="button" className="d-link" onClick={() => setRecovery(!recovery)}>{recovery ? "Use the authenticator app" : "Use a recovery code"}</button>
        <form action={signOut}><button className="d-link">Start again</button></form>
      </div>
    </div>
  );
}
