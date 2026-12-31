"use client";
import { useActionState, useRef } from "react";
import Link from "next/link";
import { signUp, type SignUpState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";
import { Submit, useErrors } from "../_components/motion";

export function SignUpForm() {
  const [s, action, pending] = useActionState<SignUpState, FormData>(signUp, { values: { username: "", email: "", phone: "", department: "" }, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s);
  return (
    <div className="d-section">
      <div>
        <h1 className="d-title-h1">Create an account</h1>
        <p className="d-muted">Next you confirm your email and connect an authenticator app, so have your phone ready.</p>
      </div>
      <form ref={form} action={action} className="d-form" noValidate>
        <DetailsFields values={s.values} errors={s.errors} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" error={s.errors.password} help="At least 10 characters. It can't be reset if you forget it." />
        <Field label="Password again" name="again" type="password" autoComplete="new-password" error={s.errors.again} />
        <Submit pending={pending} busy="Creating your account">Create account</Submit>
        <p role="alert" className="d-err">{s.failed}</p>
      </form>
      <p className="d-note">Already have one? <Link href="/d/sign-in" className="d-link">Sign in</Link></p>
    </div>
  );
}
