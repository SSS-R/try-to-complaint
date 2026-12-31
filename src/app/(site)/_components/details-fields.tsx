import type { ReactNode } from "react";
import type { DetailErrors } from "@/domain/validate";
import { Field } from "./field";

type V = { username: string; email: string; phone: string; department: string };

// The same four fields when signing up and on the profile page. `children` go under the email.
export function DetailsFields({ values, errors, children }: { values: V; errors: DetailErrors; children?: ReactNode }) {
  return (
    <>
      <Field label="Username" name="username" defaultValue={values.username} error={errors.username} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} help="Only you and admins see it." />
      <Field label="University email" name="email" type="email" defaultValue={values.email} error={errors.email} autoComplete="email" maxLength={90} />
      {children}
      <Field label="Phone" name="phone" type="tel" defaultValue={values.phone} error={errors.phone} autoComplete="tel-national" maxLength={20} />
      <Field label="Department" name="department" defaultValue={values.department} error={errors.department} maxLength={60} />
    </>
  );
}
