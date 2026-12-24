"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Minus, Plus } from "@phosphor-icons/react/dist/ssr";
import type { ReplyNode } from "@/domain/complaints";
import { ShareButton } from "./controls";
import { HideButton } from "./hide";
import { ReplyForm } from "./reply-form";
import { ReportDialog } from "./report";
import { Avatar, OfficialFlair } from "./ui";
import { countReplies, plural } from "./util";

// Same as MAX_DEPTH in src/domain/complaints.ts, which enforces it. That file is server-only.
const DEEPEST = 4;

function Node({ r, cid, depth, admin, closed }: { r: ReplyNode; cid: number; depth: number; admin: boolean; closed: boolean }) {
  const reporting = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(true);
  const [replying, setReplying] = useState(false);
  const reduce = useReducedMotion();
  const kids = r.replies;
  const n = countReplies(kids);
  return (
    <li className="d-c" id={`r${r.id}`}>
      <div className="d-c-rail">
        <Avatar size={28} />
        {kids.length > 0 && (
          <button type="button" className="d-collapse" aria-expanded={open} aria-label={open ? "Collapse replies" : `Expand ${plural(n, "reply", "replies")}`} onClick={() => setOpen(!open)}>
            {open ? <Minus size={12} weight="bold" aria-hidden="true" /> : <Plus size={12} weight="bold" aria-hidden="true" />}
          </button>
        )}
        {open && kids.length > 0 && <span className="d-line" />}
      </div>
      <div className={`d-c-main${r.official ? " d-official" : ""}`}>
        <div className="d-c-head">
          <span className="d-anon">{r.official ? "Admin team" : "Anonymous student"}</span>
          {r.official && <OfficialFlair />}
          {r.hidden && admin && <span className="d-flair">Hidden</span>}
          <span className="d-meta">· {r.ago}</span>
        </div>
        <p className={r.body ? "d-c-body" : "d-muted"}>{r.body || (r.damaged ? "This reply failed its integrity check, so its text is withheld." : "This reply was hidden by an admin.")}</p>
        <div className="d-c-actions">
          {depth < DEEPEST && !closed && !r.hidden && <button type="button" className="d-tbtn" aria-expanded={replying} onClick={() => setReplying(!replying)}>Reply</button>}
          <ShareButton id={`${cid}#r${r.id}`} text />
          {admin && <HideButton cid={cid} replyId={r.id} hidden={r.hidden} className="d-tbtn" />}
          {!admin && !closed && !r.official && !r.hidden && (
            <>
              <button type="button" className="d-tbtn" onClick={() => reporting.current?.showModal()}>Report</button>
              <ReportDialog cid={cid} replyId={r.id} dialog={reporting} />
            </>
          )}
        </div>
        {replying && <ReplyForm cid={cid} parentId={r.id} official={admin} onDone={() => { setReplying(false); setOpen(true); }} />}
      </div>
      <AnimatePresence initial={false}>
        {open && kids.length > 0 && (
          <motion.ul
            className="d-kids"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {kids.map((k) => <Node key={k.id} r={k} cid={cid} depth={depth + 1} admin={admin} closed={closed} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export function Thread({ replies, cid, admin, closed }: { replies: ReplyNode[]; cid: number; admin: boolean; closed: boolean }) {
  return <ul className="d-thread">{replies.map((r) => <Node key={r.id} r={r} cid={cid} depth={0} admin={admin} closed={closed} />)}</ul>;
}
