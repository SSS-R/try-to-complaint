"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PencilSimple, ShieldCheck, SignOut } from "@phosphor-icons/react/dist/ssr";
import { ME } from "@/mock/data";

export function ProfileForm() {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [p, setP] = useState({ username: ME.username, email: ME.email, department: ME.department });

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setP({ username: String(d.get("username")), email: String(d.get("email")), department: String(d.get("department")) });
    setEditing(false);
  }

  return (
    <>
      <section className="block" aria-labelledby="acct">
        <h2 id="acct" className="disp h2">Your details</h2>
        {editing ? (
          <form onSubmit={save} className="panel">
            <div className="field">
              <label className="label" htmlFor="username">Username</label>
              <input id="username" name="username" className="input" defaultValue={p.username} required />
            </div>
            <div className="field">
              <label className="label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" className="input" defaultValue={p.email} required />
            </div>
            <div className="field">
              <label className="label" htmlFor="department">Department</label>
              <input id="department" name="department" className="input" defaultValue={p.department} required />
            </div>
            <div className="actions" style={{ marginTop: "1.5rem" }}>
              <button type="submit" className="btn btn--primary">Save changes</button>
              <button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="panel">
            <dl className="kv">
              <div><dt>Username</dt><dd>{p.username}</dd></div>
              <div><dt>Email</dt><dd style={{ overflowWrap: "anywhere" }}>{p.email}</dd></div>
              <div><dt>Department</dt><dd>{p.department}</dd></div>
            </dl>
            <button type="button" className="btn btn--ghost" style={{ marginTop: "1.25rem" }} onClick={() => setEditing(true)}>
              <PencilSimple size={22} weight="bold" aria-hidden="true" />Edit details
            </button>
          </div>
        )}
        <p className="note">Sample data. Changes stay on this page and are not saved.</p>
      </section>
      <section className="block" aria-labelledby="sec">
        <h2 id="sec" className="disp h2">Security</h2>
        <div className="panel assure">
          <ShieldCheck size={32} weight="bold" aria-hidden="true" />
          <p><strong>Two-step sign-in is on.</strong> Every sign-in asks for your password and a code from your authenticator app.</p>
        </div>
        <div>
          <button type="button" className="btn btn--ghost" onClick={() => router.push("/a/sign-in")}>
            <SignOut size={22} weight="bold" aria-hidden="true" />Sign out everywhere
          </button>
        </div>
      </section>
    </>
  );
}
