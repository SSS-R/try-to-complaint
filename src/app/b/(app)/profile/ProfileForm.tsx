"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, SignOut } from "@phosphor-icons/react/dist/ssr";
import Field from "../../_components/Field";

type Me = { username: string; email: string; department: string; twoFactor: boolean };

export default function ProfileForm({ me }: { me: Me }) {
  const router = useRouter();
  const [err, setErr] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const x: Record<string, string> = {};
    if (!String(f.get("username") ?? "").trim()) x.username = "Username cannot be empty.";
    if (!String(f.get("email") ?? "").includes("@")) x.email = "Enter a valid email address.";
    if (!String(f.get("department") ?? "").trim()) x.department = "Enter your department.";
    setErr(x);
    setSaved(!Object.keys(x).length);
  }

  return (
    <div className="stack">
      <p className="sc soft">Sample data. Edits are not sent anywhere.</p>
      <form onSubmit={save} noValidate>
        <Field id="username" label="Username" error={err.username}>
          <input id="username" name="username" className="ctl" defaultValue={me.username} autoComplete="username" aria-invalid={!!err.username} aria-describedby="username-e" />
        </Field>
        <Field id="email" label="Email" error={err.email}>
          <input id="email" name="email" type="email" className="ctl" defaultValue={me.email} autoComplete="email" aria-invalid={!!err.email} aria-describedby="email-e" />
        </Field>
        <Field id="department" label="Department" error={err.department}>
          <input id="department" name="department" className="ctl" defaultValue={me.department} aria-invalid={!!err.department} aria-describedby="department-e" />
        </Field>
        <div className="actions" style={{ marginTop: "2rem" }}>
          <button type="submit" className="btn btn-primary">Save changes</button>
          {saved && <p role="status" className="sc">Saved.</p>}
        </div>
      </form>
      <p style={{ display: "flex", gap: "0.5rem", alignItems: "center", paddingTop: "1rem" }}>
        <ShieldCheck size={22} aria-hidden="true" />
        Two-step sign-in is {me.twoFactor ? "on" : "off"}.
      </p>
      <div className="actions">
        <button type="button" className="btn" onClick={() => router.push("/b/sign-in")}>
          <SignOut size={20} aria-hidden="true" />Sign out everywhere
        </button>
      </div>
    </div>
  );
}
