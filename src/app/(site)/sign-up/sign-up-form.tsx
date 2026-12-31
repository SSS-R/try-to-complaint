"use client";
import { useActionState, useRef } from "react";
import Link from "next/link";
import { PASSWORD_HELP } from "@/domain/validate";
import { signUp, type SignUpState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";
import { Submit, useErrors, useSend } from "../_components/motion";

export function SignUpForm() {
  const [s, action, pending] = useActionState<SignUpState, FormData>(signUp, { values: { username: "", email: "", phone: "", department: "" }, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s);
  const { props, err } = useSend(form, s, action);
  return (
    <div className="d-section">
      <div>
        <h1 className="d-title-h1">Create an account</h1>
        <p className="d-muted">Next you confirm your email and connect an authenticator app, so have your phone ready.</p>
      </div>
      <form ref={form} {...props} className="d-form">
        <DetailsFields values={s.values} errors={s.errors} err={err} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" error={err(s.errors.password, "password")} help={`${PASSWORD_HELP} It can't be reset if you forget it.`} />
        <Field label="Password again" name="again" type="password" autoComplete="new-password" error={err(s.errors.again, "again", "password")} />
        <Submit pending={pending} busy="Creating your account">Create account</Submit>
        <p role="alert" className="d-err">{s.failed}</p>
      </form>
      <p className="d-note">Already have one? <Link href="/sign-in" className="d-link">Sign in</Link></p>
    </div>
  );
}
