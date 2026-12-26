import Link from "next/link";
import { BellSlash } from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { getInbox } from "@/domain/complaints";
import { AdminOffer } from "../_components/admin-offer";
import { InboxSeen } from "../_components/inbox-seen";
import { Shell } from "../_components/shell";
import { Load } from "../_components/ui";

export default function Inbox() {
  return (
    <Shell nav="inbox">
      <h1 className="d-feedtitle">Inbox</h1>
      <Load bars={[["70%", 16, 24], ["90%", 14], ["62%", 16, 40], ["84%", 14], ["70%", 16, 40], ["50%", 14]]} label="Loading your updates"><Updates /></Load>
    </Shell>
  );
}

async function Updates() {
  const items = await getInbox(await currentUser());
  return (
    <>
      <AdminOffer />
      {items.some((n) => n.unread) && <InboxSeen />}
      {items.length ? (
        <ul className="d-inbox d-stack">
          {items.map((n) => (
            <li key={n.key}>
              <Link href={`/d/c/${n.post.id}`} className="d-note-row" data-unread={n.unread || undefined}>
                <span className="d-note-t">
                  <strong>{n.text}</strong>
                  {n.excerpt && <span className="d-muted d-clamp">{n.excerpt}</span>}
                </span>
                <span className="d-meta">{n.unread && <strong>New </strong>}{n.ago}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="d-empty d-arrive">
          <BellSlash size={36} aria-hidden="true" />
          <h2 className="d-h2">Nothing new</h2>
          <p className="d-muted">When an admin replies or the status of one of your complaints changes, it shows up here.</p>
        </div>
      )}
    </>
  );
}
