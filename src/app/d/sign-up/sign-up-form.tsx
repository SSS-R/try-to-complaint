"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { signUp, type SignUpState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";

export function SignUpForm() {
  const [s, action, pending] = useActionState<SignUpState, FormData>(signUp, { values: { username: "", email: "", phone: "", department: "" }, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus(); }, [s]);
  return (
    <div className="d-card d-pad d-section" style={{ gap: 18 }}>
      <div>
        <h1 className="d-title-h1">Create an account</h1>
        <p className="d-muted">Next you connect an authenticator app, so have your phone ready.</p>
      </div>
      <form ref={form} action={action} className="d-form" noValidate>
        <DetailsFields values={s.values} errors={s.errors} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" error={s.errors.password} help="At least 10 characters. A forgotten password can't be reset, because it is also what proves your posts are yours." />
        <Field label="Password again" name="again" type="password" autoComplete="new-password" error={s.errors.again} />
        <button className="d-btn d-btn-primary" disabled={pending}>{pending ? "Creating your account" : "Create account"}</button>
        <p role="alert" className="d-err">{s.failed}</p>
      </form>
      <p className="d-note">Already have one? <Link href="/d/sign-in" className="d-link">Sign in</Link></p>
    </div>
  );
}
