"use client";
import { useActionState, useEffect, useRef } from "react";
import { savePassword, saveProfile, type PasswordState, type ProfileState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";

export function ProfileForm({ joined, values }: { joined: string; values: ProfileState["values"] }) {
  const [s, action, pending] = useActionState<ProfileState, FormData>(saveProfile, { values, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus(); }, [s]);
  return (
    <form ref={form} action={action} className="d-card d-pad d-form" noValidate>
      <h1 className="d-title-h1">Profile</h1>
      <p className="d-help">Stored encrypted with RSA-OAEP and never shown next to a post. Joined {joined}.</p>
      <DetailsFields values={s.values} errors={s.errors} />
      <div className="d-row">
        <button className="d-btn d-btn-primary" disabled={pending}>{pending ? "Saving" : "Save changes"}</button>
        <span role="status" className="d-note">{s.saved ? "Saved." : ""}</span>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState<PasswordState, FormData>(savePassword, { errors: {} });
  return (
    <form action={action} className="d-card d-pad d-form" noValidate>
      <h2 className="d-h2">Change password</h2>
      <Field label="Current password" name="current" type="password" autoComplete="current-password" error={s.errors.current} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" error={s.errors.password} help="At least 10 characters. Your other devices are signed out." />
      <Field label="New password again" name="again" type="password" autoComplete="new-password" error={s.errors.again} />
      <div className="d-row">
        <button className="d-btn d-btn-ghost" disabled={pending}>{pending ? "Changing" : "Change password"}</button>
        <span role="status" className="d-note">{s.saved ? "Password changed." : ""}</span>
      </div>
    </form>
  );
}
