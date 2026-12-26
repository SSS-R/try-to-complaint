import { requireAdmin } from "@/auth/current-user";
import { getUsers } from "@/domain/admin";
import { shortDate } from "@/domain/time";
import { getOpenVotes, type OpenVote } from "@/domain/votes";
import { AdminShell, Empty } from "../../_components/admin-shell";
import { ConfirmButton, RunButton } from "../../_components/confirm";
import { suggestAdmin, switchUser, voteOn } from "../actions";

const PAGE = 50;

export default async function Users(props: PageProps<"/d/admin/users">) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.replaceAll("\0", "").trim().slice(0, 60) || undefined;
  const [rows, open] = await Promise.all([getUsers({ q, limit: PAGE + 1 }), getOpenVotes(me)]);
  const voting = new Set(open.map((v) => v.userId));
  return (
    <AdminShell tab="users" title="Users">
      <p className="d-muted">Accounts only, never what someone posted.</p>
      {open.length > 0 && (
        <section aria-labelledby="votes-h" className="d-votes">
          <h2 id="votes-h" className="d-ph2">Open votes</h2>
          <ul className="d-stack">{open.map((v) => <Vote key={v.id} v={v} />)}</ul>
        </section>
      )}
      <form className="d-filter" action="/d/admin/users">
        <label className="d-field"><span className="d-label">Username</span><input key={q} name="q" type="search" className="d-input" defaultValue={q} maxLength={60} /></label>
        <button className="d-btn">Search</button>
      </form>
      {rows.length ? (
        <ul className="d-stack">
          {rows.slice(0, PAGE).map((u) => (
            <li key={u.id} className="d-user">
              <span className="d-note-t">
                <strong>{u.username}{u.id === me && " (you)"}</strong>
                <span className="d-note">{u.role === "admin" ? "Admin" : "Student"}, joined {shortDate(u.joined)}{u.disabled && ", disabled"}</span>
                {!u.disabled && u.role === "student" && u.blocker && <span className="d-note">{u.blocker}</span>}
              </span>
              {u.id !== me && (
                <span className="d-row d-user-b">
                  {voting.has(u.id) ? <span className="d-note">Vote open</span>
                    : u.role === "admin" && !u.disabled ? <ConfirmButton label="Suggest removing" title={`Suggest removing ${u.username} as admin?`} text="Every other admin has to say yes within 7 days. You say yes by suggesting it. They become a student again." go="Start the vote" run={suggestAdmin.bind(null, u.id, false)} />
                    : !u.blocker && <ConfirmButton label="Suggest as admin" title={`Suggest ${u.username} as an admin?`} text="First they have to accept. Then every admin has to say yes within 7 days, and one no ends it. You say yes by suggesting it." go="Suggest them" run={suggestAdmin.bind(null, u.id, true)} />}
                  {u.disabled
                    ? <RunButton label="Enable" run={switchUser.bind(null, u.id, false)} />
                    : u.role === "student" && <ConfirmButton label="Disable" title={`Disable ${u.username}?`} text="They can't use the site until an admin enables them again. Their posts stay." go="Disable" run={switchUser.bind(null, u.id, true)} />}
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

function Vote({ v }: { v: OpenVote }) {
  const add = v.kind === "add", all = v.yes.length + v.waiting.length;
  return (
    <li className="d-fill d-panel">
      <div>
        <strong>{add ? `Make ${v.username} an admin` : `Remove ${v.username} as admin`}</strong>
        <p className="d-note">{v.accepted ? `${v.yes.length} of ${all} said yes. Closes ${v.closes}.` : `Waiting for them to accept. Closes ${v.closes}.`}</p>
      </div>
      {v.accepted && v.waiting.length > 0 && <p className="d-muted">Still to vote: {v.waiting.join(", ")}</p>}
      {v.mine === "self" ? <p className="d-muted">This is about you, so you don&apos;t vote.</p> : (
        <div className="d-row">
          {v.mine === "ask" && <ConfirmButton label="Vote yes" className="d-btn d-btn-primary d-btn-sm" title={add ? `Make ${v.username} an admin?` : `Remove ${v.username} as admin?`} text={v.waiting.length > 1 ? "It happens once every admin has said yes." : "Yours is the last vote, so it happens right away."} go="Vote yes" run={voteOn.bind(null, v.id, true)} />}
          <ConfirmButton label={v.mine === "ask" ? "Vote no" : v.mine === "yes" ? "Change to no" : "Stop this"} title="End this vote?" text="One no is enough to end it. Someone can suggest it again later." go="End the vote" run={voteOn.bind(null, v.id, false)} />
          {v.mine === "yes" && <span className="d-note">You said yes</span>}
        </div>
      )}
    </li>
  );
}

export const instant = false;
