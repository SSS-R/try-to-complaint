"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, SignOut } from "@phosphor-icons/react/dist/ssr";
import { ME } from "@/mock/data";
import { Shell } from "../shell";
import { VaultInspector } from "../vault";

export default function Profile() {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [email, setEmail] = useState(ME.email);
  const [dept, setDept] = useState(ME.department);
  const [saved, setSaved] = useState(false);

  return (
    <Shell>
      <div className="page-head">
        <h1>Profile</h1>
      </div>
      <div className="profile-grid">
        <div className="group" style={{ gap: 24 }}>
          {edit ? (
            <form className="form" onSubmit={(e) => { e.preventDefault(); setEdit(false); setSaved(true); }}>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="dept">Department</label>
                <input id="dept" className="input" value={dept} onChange={(e) => setDept(e.target.value)} />
              </div>
              <div className="row">
                <button className="btn btn-primary" type="submit">Save changes</button>
                <button className="btn btn-secondary" type="button" onClick={() => setEdit(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <dl className="rows">
                <div><dt>Username</dt><dd className="mono">{ME.username}</dd></div>
                <div><dt>Email</dt><dd>{email}</dd></div>
                <div><dt>Department</dt><dd>{dept}</dd></div>
                <div><dt>Joined</dt><dd>{ME.joined}</dd></div>
                <div><dt>Two-step sign-in</dt><dd className="status"><ShieldCheck size={18} weight="bold" aria-hidden /> On</dd></div>
              </dl>
              {saved && <p role="status" className="helper">Changes saved.</p>}
              <div className="row">
                <button className="btn btn-secondary" type="button" onClick={() => { setEdit(true); setSaved(false); }}>Edit profile</button>
                <button className="btn btn-secondary" type="button" onClick={() => router.push("/c")}><SignOut size={18} aria-hidden /> Sign out everywhere</button>
              </div>
            </>
          )}
          <p className="sample">Sample data. Edits stay in this page only.</p>
        </div>
        <div className="group">
          <h2 style={{ fontSize: "1.25rem" }}>How your profile is stored</h2>
          <p className="muted">The database never holds these fields in readable form.</p>
          <div className="ground"><VaultInspector record={ME.storedProfile} label="Profile record" /></div>
        </div>
      </div>
    </Shell>
  );
}
