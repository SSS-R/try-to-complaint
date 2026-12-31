"use client";
import { useActionState, useRef } from "react";
import { savePassword, saveProfile, type PasswordState, type ProfileState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";
import { Submit, useAfter, useErrors } from "../_components/motion";
import { toast } from "../_components/toast";

export function ProfileForm({ joined, values }: { joined: string; values: ProfileState["values"] }) {
  const [s, action, pending] = useActionState<ProfileState, FormData>(saveProfile, { values, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s);
  useAfter(s, () => {
    if (s.saved) toast("Saved");
    else if (s.sentTo && !Object.keys(s.errors).length) { toast("Code sent"); form.current?.querySelector<HTMLInputElement>("[name=code]")?.focus(); }
  });
  return (
    <form ref={form} action={action} className="d-form" noValidate>
      <h1 className="d-title-h1">Profile</h1>
      <p className="d-help">Encrypted, and never shown next to a post. You joined on {joined}.</p>
      <DetailsFields values={s.values} errors={s.errors}>
        {s.sentTo && <Field label="Code from the email" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} error={s.errors.code} help={`We sent it to ${s.sentTo}. It stops working after 90 seconds. Your changes are saved once you enter it.`} />}
      </DetailsFields>
      <div className="d-row">
        <Submit pending={pending} busy="Saving">Save changes</Submit>
        {s.sentTo && <button name="again" value="1" className="d-link" disabled={pending}>Send it again</button>}
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState<PasswordState, FormData>(savePassword, { errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s);
  useAfter(s, () => { if (s.saved) toast("Password changed"); });
  return (
    <form ref={form} action={action} className="d-form" noValidate>
      <h2 className="d-h2">Change password</h2>
      <Field label="Current password" name="current" type="password" autoComplete="current-password" error={s.errors.current} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" error={s.errors.password} help="At least 10 characters. Your other devices are signed out." />
      <Field label="New password again" name="again" type="password" autoComplete="new-password" error={s.errors.again} />
      <div className="d-row">
        <Submit className="d-btn" pending={pending} busy="Changing">Change password</Submit>
      </div>
    </form>
  );
}
