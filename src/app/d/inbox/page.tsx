import { Suspense } from "react";
import Link from "next/link";
import { BellSlash } from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { getInbox } from "@/domain/complaints";
import { InboxSeen } from "../_components/inbox-seen";
import { Shell } from "../_components/shell";
import { BoardIcon, StatusTrack } from "../_components/ui";

export default function Inbox() {
  return (
    <Shell nav="inbox">
      <h1 className="d-feedtitle">Inbox</h1>
      <Suspense fallback={<p className="d-note">Loading your updates</p>}><Updates /></Suspense>
    </Shell>
  );
}

async function Updates() {
  const items = await getInbox(await currentUser());
  return (
    <>
      {items.some((n) => n.unread) && <InboxSeen />}
      {items.length ? (
        <ul className="d-inbox d-stack">
          {items.map((n) => (
            <li key={n.key}>
              <Link href={`/d/c/${n.post.id}`} className="d-note-row" data-unread={n.unread || undefined}>
                <BoardIcon slug={n.post.board} size={36} />
                <span className="d-note-t">
                  <strong>{n.unread && <span className="d-sr">Unread. </span>}{n.text}</strong>
                  {n.excerpt && <span className="d-muted d-clamp">{n.excerpt}</span>}
                  <StatusTrack c={n.post} variant="mini" />
                </span>
                <span className="d-meta">{n.ago}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="d-empty">
          <BellSlash size={36} aria-hidden="true" />
          <h2 className="d-h2">Nothing new</h2>
          <p className="d-muted">When an admin replies or the status of one of your complaints changes, it shows up here.</p>
        </div>
      )}
    </>
  );
}
