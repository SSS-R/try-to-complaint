import Link from "next/link";
import { Flag } from "@phosphor-icons/react/dist/ssr";
import { requireAdmin } from "@/auth/current-user";
import { getQueue } from "@/domain/admin";
import { BOARDS, STATUSES, STATUS_LABEL, boardName } from "@/domain/boards";
import { parseStatus } from "@/domain/validate";
import { AdminShell, Empty } from "../_components/admin-shell";
import { BoardIcon, Flair } from "../_components/ui";
import { parseBoard, plural } from "../_components/util";

const PAGE = 50;

export default async function Queue(props: PageProps<"/d/admin">) {
  const sp = await props.searchParams;
  await requireAdmin();
  const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
  const board = parseBoard(one(sp.board));
  const status = parseStatus(one(sp.status)) ?? undefined;
  const rows = await getQueue({ board, status, limit: PAGE + 1 });
  return (
    <AdminShell tab="queue" title="Complaint queue">
      <form className="d-filter" action="/d/admin">
        <label className="d-field"><span className="d-label">Status</span>
          <select key={status} name="status" className="d-input" defaultValue={status ?? ""}>
            <option value="">Open</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="d-field"><span className="d-label">Board</span>
          <select key={board} name="board" className="d-input" defaultValue={board ?? ""}>
            <option value="">All boards</option>
            {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </label>
        <button className="d-btn d-btn-ghost">Filter</button>
      </form>
      {rows.length ? (
        <ul className="d-stack">
          {rows.slice(0, PAGE).map((c) => (
            <li key={c.id}>
              <Link href={`/d/c/${c.id}`} className="d-note-row">
                <BoardIcon slug={c.board} size={36} />
                <span className="d-note-t">
                  <strong>{c.title}</strong>
                  <span className="d-note">#{c.id} · {boardName(c.board)} · {c.ago}</span>
                  <span className="d-tags">
                    <Flair status={c.status} />
                    {c.hidden && <span className="d-flair">Hidden</span>}
                    {c.reports > 0 && <span className="d-flair"><Flag size={12} weight="fill" aria-hidden="true" />{plural(c.reports, "report", "reports")}</span>}
                  </span>
                </span>
                <span className="d-q-n"><strong>{c.meToo}</strong><span className="d-note">Me too</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty title="Nothing here" text="No complaints match this filter." />}
      {rows.length > PAGE && <p className="d-note">Showing the first {PAGE}. Filter by board to see the rest.</p>}
    </AdminShell>
  );
}

export const instant = false;
