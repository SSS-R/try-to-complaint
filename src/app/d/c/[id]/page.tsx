import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, EyeSlash, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { boardName } from "@/domain/boards";
import { getPost, getReplies } from "@/domain/complaints";
import { parseId } from "@/domain/validate";
import { AdminPanel } from "../../_components/admin-panel";
import { PostCard } from "../../_components/post-card";
import { ReplyForm } from "../../_components/reply-form";
import { Shell } from "../../_components/shell";
import { Thread } from "../../_components/thread";
import { StatusTrack } from "../../_components/ui";
import { Vault } from "../../_components/vault";
import { homeHref, plural } from "../../_components/util";

export default async function Detail(props: PageProps<"/d/c/[id]">) {
  const id = parseId((await props.params).id);
  const me = await currentUser();
  const c = id && (await getPost(me, id));
  if (!c) notFound();
  const replies = await getReplies(c.id, me.admin);
  const bad = !c.stored.macValid;
  return (
    <Shell board={c.board} aboutBoard={c.board}>
      <div className="d-detail">
        <Link href={homeHref({ board: c.board })} className="d-iconbtn d-back" aria-label={`Back to ${boardName(c.board)}`}>
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <PostCard c={c} big plain={me.admin || c.hidden} />
        {c.hidden && (
          <div className="d-fail">
            <EyeSlash size={22} aria-hidden="true" />
            <div>
              <p>Hidden by an admin. Only {me.admin ? "its author and admins" : "you and admins"} can see it.</p>
              {c.hiddenReason && <p style={{ fontWeight: 400 }}>Reason: {c.hiddenReason}</p>}
            </div>
          </div>
        )}
        {me.admin && <AdminPanel id={c.id} status={c.status} hidden={c.hidden} />}
        <section className="d-panel" aria-labelledby="tl-h">
          <h2 id="tl-h" className="d-ph2">Status</h2>
          <StatusTrack c={c} variant="full" />
        </section>
        {bad && (
          <div className="d-fail" role="alert">
            <WarningOctagon size={22} aria-hidden="true" />
            <div>
              <p>Integrity check failed. This record was changed outside the app.</p>
              <p style={{ fontWeight: 400 }}>The content is withheld because it can no longer be trusted. The sealed record is open below.</p>
            </div>
          </div>
        )}
        <Vault record={c.stored} defaultOpen={bad} />
        {!c.hidden && <ReplyForm cid={c.id} official={me.admin} />}
        <section id="replies" aria-labelledby="rp-h">
          <h2 id="rp-h" className="d-ph2 d-rp-h">{plural(c.replyCount, "reply", "replies")}</h2>
          {replies.length ? <Thread replies={replies} cid={c.id} admin={me.admin} closed={c.hidden} /> : <p className="d-muted" style={{ padding: "16px 0" }}>No replies yet.</p>}
        </section>
      </div>
    </Shell>
  );
}

export const instant = false;
