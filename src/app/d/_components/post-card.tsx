import Link from "next/link";
import { ViewTransition } from "react";
import { WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import { boardName } from "@/domain/boards";
import type { Post } from "@/domain/complaints";
import { PostMenu, ShareButton } from "./controls";
import { MeToo } from "./me-too";
import { StatusLine } from "./ui";
import { homeHref, plural } from "./util";

// big = the complaint's own page: h1, full text, and the status history below it instead of one word.
// plain = admins and hidden posts: the numbers show, without the student buttons.
// The shared transition name is what lets a post in the feed open into its page.
export function PostCard({ c, big, plain }: { c: Post; big?: boolean; plain?: boolean }) {
  const Title = big ? "h1" : "h2";
  return (
    <ViewTransition name={`post-${c.id}`} share="ticket" default="none">
      <article className={`d-post${big ? " d-post-lg" : ""}`}>
        <div className="d-ph">
          <Title className="d-title">{big ? c.title : <Link href={`/d/c/${c.id}`} className="d-tl">{c.title}</Link>}</Title>
          {!plain && <PostMenu id={c.id} hideable={!big} editable={c.editable} reportable={c.reportable} />}
        </div>
        {c.damaged
          ? <p className="d-status"><WarningOctagon size={18} weight="fill" aria-hidden="true" />Someone changed it outside the site, so its text is withheld.</p>
          : <p className={big ? "d-full" : "d-excerpt"}>{c.body}</p>}
        <div className="d-meta d-facts-line">
          <Link href={homeHref({ board: c.board })}>{boardName(c.board)}</Link>
          <span>{c.ago}</span>
          <span>#{c.id}</span>
          {c.edited && <span>Edited</span>}
          {c.hidden && <span>Hidden</span>}
          {!big && <StatusLine status={c.status} />}
        </div>
        <div className="d-actions">
          {plain ? <span className="d-note">{plural(c.meToo, "student", "students")}</span> : <MeToo id={c.id} count={c.meToo} on={c.meTooOn} />}
          <Link href={`/d/c/${c.id}#replies`} className="d-tbtn">{plural(c.replyCount, "reply", "replies")}</Link>
          <ShareButton id={c.id} />
        </div>
      </article>
    </ViewTransition>
  );
}
