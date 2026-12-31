"use client";
import { useActionState, useRef } from "react";
import { PASSWORD_HELP } from "@/domain/validate";
import { savePassword, saveProfile, type PasswordState, type ProfileState } from "../account-actions";
import { DetailsFields } from "../_components/details-fields";
import { Field } from "../_components/field";
import { Submit, useAfter, useErrors, useSend } from "../_components/motion";
import { toast } from "../_components/toast";

export function ProfileForm({ joined, values }: { joined: string; values: ProfileState["values"] }) {
  const [s, action, pending] = useActionState<ProfileState, FormData>(saveProfile, { values, errors: {} });
  const form = useRef<HTMLFormElement>(null);
  useErrors(form, s);
  const { props, err } = useSend(form, s, action);
  useAfter(s, () => {
    if (s.saved) toast("Saved");
    else if (s.sentTo && !Object.keys(s.errors).length) { toast("Code sent"); form.current?.querySelector<HTMLInputElement>("[name=code]")?.focus(); }
  });
  return (
    <form ref={form} {...props} className="d-form">
      <h1 className="d-title-h1">Profile</h1>
      <p className="d-help">Encrypted, and never shown next to a post. You joined on {joined}.</p>
      <DetailsFields values={s.values} errors={s.errors} err={err}>
        {s.sentTo && <Field label="Code from the email" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} error={err(s.errors.code, "code")} help={`We sent it to ${s.sentTo}. It stops working after 90 seconds. Your changes are saved once you enter it.`} />}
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
  const { props, err } = useSend(form, s, action, !s.saved); // kept until it is saved: one wrong digit would mean typing all four again
  useAfter(s, () => { if (s.saved) toast("Password changed"); });
  return (
    <form ref={form} {...props} className="d-form">
      <h2 className="d-h2">Change password</h2>
      <Field label="Current password" name="current" type="password" autoComplete="current-password" error={err(s.errors.current, "current")} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" error={err(s.errors.password, "password")} help={`${PASSWORD_HELP} Your other devices are signed out.`} />
      <Field label="New password again" name="again" type="password" autoComplete="new-password" error={err(s.errors.again, "again", "password")} />
      <Field label="Authenticator code" name="app" autoComplete="one-time-code" maxLength={14} error={err(s.errors.app, "app")} help="The 6 digits in your authenticator app, or a recovery code." />
      <div className="d-row">
        <Submit className="d-btn" pending={pending} busy="Changing">Change password</Submit>
      </div>
    </form>
  );
}
