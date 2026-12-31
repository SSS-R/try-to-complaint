"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OFFICE } from "@/domain/boards";
import type { ReplyNode } from "@/domain/complaints";
import { ShareButton } from "./controls";
import { HideButton } from "./hide";
import { Swap } from "./motion";
import { ReplyForm } from "./reply-form";
import { ReportDialog } from "./report";
import { countReplies, plural } from "./util";

// Same as MAX_DEPTH in src/domain/complaints.ts, which enforces it. That file is server-only.
const DEEPEST = 4;

function Node({ r, cid, depth, admin, closed, paused }: { r: ReplyNode; cid: number; depth: number; admin: boolean; closed: boolean; paused: boolean }) {
  const reporting = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(true);
  const [replying, setReplying] = useState(false);
  const reduce = useReducedMotion();
  const kids = r.replies;
  const n = countReplies(kids);
  return (
    <li className="d-c" id={`r${r.id}`}>
      <div className={r.official ? "d-official" : undefined}>
        <div className="d-c-head">
          <strong>{!r.official ? "Anonymous student" : r.source ? `From ${OFFICE[r.source]}` : "Admin"}</strong>
          {r.source && <span className="d-note">Posted by an admin</span>}
          <span className="d-note">{r.ago}</span>
          {r.hidden && admin && <span className="d-note">Hidden</span>}
        </div>
        <p className={r.body ? "d-c-body" : "d-muted"}>{r.body || (r.damaged ? "This reply failed its integrity check, so its text is withheld." : "This reply was hidden by an admin.")}</p>
        <div className="d-c-actions">
          {depth < DEEPEST && !closed && !paused && !r.hidden && <button type="button" className="d-tbtn" aria-expanded={replying} onClick={() => setReplying(!replying)}>Reply</button>}
          <ShareButton id={`${cid}#r${r.id}`} text />
          {n > 0 && <button type="button" className="d-tbtn" aria-expanded={open} onClick={() => setOpen(!open)}><Swap text={`${open ? "Hide" : "Show"} ${plural(n, "reply", "replies")}`} /></button>}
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
            {kids.map((k) => <Node key={k.id} r={k} cid={cid} depth={depth + 1} admin={admin} closed={closed} paused={paused} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export function Thread({ replies, cid, admin, closed, paused }: { replies: ReplyNode[]; cid: number; admin: boolean; closed: boolean; paused: boolean }) {
  return <ul className="d-thread">{replies.map((r) => <Node key={r.id} r={r} cid={cid} depth={0} admin={admin} closed={closed} paused={paused} />)}</ul>;
}
