import Link from "next/link";
import { SealCheck, SealWarning, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import { boardName } from "@/domain/boards";
import type { Post } from "@/domain/complaints";
import { PostMenu, ShareButton } from "./controls";
import { MeToo } from "./me-too";
import { BoardIcon, SealBadge, StatusTrack } from "./ui";
import { homeHref, plural } from "./util";

// big = detail page: h1, full body, no row-click overlay, expanded status track lives below.
// plain = the landing page, admins and hidden posts: the numbers show, without the student buttons.
export function PostCard({ c, big, plain }: { c: Post; big?: boolean; plain?: boolean }) {
  const bad = !c.stored.macValid;
  const Title = big ? "h1" : "h2";
  const SealIcon = bad ? SealWarning : SealCheck;
  return (
    <article className={`d-post${big ? " d-post-lg" : ""}`}>
      <div className="d-ph">
        <Link href={homeHref({ board: c.board })} className="d-pb"><BoardIcon slug={c.board} />{boardName(c.board)}</Link>
        <span className="d-meta">· {c.ago}{c.edited && " · Edited"}{c.hidden && " · Hidden"}</span>
        <span className="d-ph-r">
          <SealBadge plate={c.id} bad={bad} />
          {!plain && <PostMenu id={c.id} hideable={!big} editable={c.editable} reportable={c.reportable} />}
        </span>
      </div>
      <div className="d-inset">
        <Title className="d-title">
          {big ? c.title : <Link href={`/d/c/${c.id}`} className="d-tl">{c.title}</Link>}
        </Title>
        {bad ? (
          <p className="d-withheld"><WarningOctagon size={18} aria-hidden="true" />Content withheld. Integrity check failed.</p>
        ) : (
          <p className={big ? "d-full" : "d-excerpt"}>{c.body}</p>
        )}
      </div>
      {!big && <StatusTrack c={c} />}
      <div className="d-actions">
        {plain ? <span className="d-note">{plural(c.meToo, "student", "students")}</span> : <MeToo id={c.id} count={c.meToo} on={c.meTooOn} />}
        <Link href={`/d/c/${c.id}#replies`} className="d-tbtn">{plural(c.replyCount, "reply", "replies")}</Link>
        <span className="d-actions-r">
          <Link href={`/d/c/${c.id}#vault`} className={`d-btn-sq d-sqicon${bad ? " d-bad" : ""}`} aria-label={bad ? "Integrity check failed, view sealed record" : "View sealed record"}>
            <SealIcon size={18} weight={bad ? "fill" : "regular"} aria-hidden="true" />
          </Link>
          <ShareButton id={c.id} />
        </span>
      </div>
    </article>
  );
}
