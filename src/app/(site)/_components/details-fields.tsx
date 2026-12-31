import type { ReactNode } from "react";
import type { DetailErrors } from "@/domain/validate";
import { Field } from "./field";

type V = { username: string; email: string; phone: string; department: string };

// The same four fields when signing up and on the profile page. `children` go under the email.
export function DetailsFields({ values, errors, err, children }: { values: V; errors: DetailErrors; err: (text: string | undefined, name: string) => string | undefined; children?: ReactNode }) {
  return (
    <>
      <Field label="Username" name="username" defaultValue={values.username} error={err(errors.username, "username")} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} help="Only you and admins see it." />
      <Field label="University email" name="email" type="email" defaultValue={values.email} error={err(errors.email, "email")} autoComplete="email" maxLength={90} />
      {children}
      <Field label="Phone" name="phone" type="tel" defaultValue={values.phone} error={err(errors.phone, "phone")} autoComplete="tel-national" maxLength={20} />
      <Field label="Department" name="department" defaultValue={values.department} error={err(errors.department, "department")} maxLength={60} />
    </>
  );
}
