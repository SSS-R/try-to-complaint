import { requireAdmin } from "@/auth/current-user";
import { getUsers } from "@/domain/admin";
import { shortDate } from "@/domain/time";
import { AdminShell, Empty } from "../../_components/admin-shell";
import { ConfirmButton, RunButton } from "../../_components/confirm";
import { Avatar } from "../../_components/ui";
import { switchRole, switchUser } from "../actions";

const PAGE = 50;

export default async function Users(props: PageProps<"/d/admin/users">) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.replaceAll("\0", "").trim().slice(0, 60) || undefined;
  const rows = await getUsers({ q, limit: PAGE + 1 });
  return (
    <AdminShell tab="users" title="Users">
      <p className="d-muted">Accounts only. This page never shows what someone posted.</p>
      <form className="d-filter" action="/d/admin/users">
        <label className="d-field"><span className="d-label">Username</span><input key={q} name="q" type="search" className="d-input" defaultValue={q} maxLength={60} /></label>
        <button className="d-btn d-btn-ghost">Search</button>
      </form>
      {rows.length ? (
        <ul className="d-stack">
          {rows.slice(0, PAGE).map((u) => (
            <li key={u.id} className="d-user">
              <Avatar size={36} />
              <span className="d-note-t">
                <strong>{u.username}{u.id === me && " (you)"}</strong>
                <span className="d-note">{u.role === "admin" ? "Admin" : "Student"} · joined {shortDate(u.joined)}{u.disabled && " · Disabled"}</span>
              </span>
              {u.id !== me && (
                <span className="d-row d-user-b">
                  {u.role === "admin"
                    ? <ConfirmButton label="Make student" title={`Make ${u.username} a student?`} text="They lose the admin pages at once." go="Make student" run={switchRole.bind(null, u.id, false)} />
                    : <ConfirmButton label="Make admin" title={`Make ${u.username} an admin?`} text="They can change statuses, hide posts and manage users. They still can't see who wrote a complaint." go="Make admin" run={switchRole.bind(null, u.id, true)} />}
                  {u.disabled
                    ? <RunButton label="Enable" run={switchUser.bind(null, u.id, false)} />
                    : <ConfirmButton label="Disable" title={`Disable ${u.username}?`} text="They can't use the site until an admin enables them again. Their posts stay." go="Disable" run={switchUser.bind(null, u.id, true)} />}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : <Empty title="No users found" text="Try a shorter part of the username." />}
      {rows.length > PAGE && <p className="d-note">Showing the first {PAGE}. Search to find someone else.</p>}
    </AdminShell>
  );
}

export const instant = false;
