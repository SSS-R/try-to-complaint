"use client";
import { useId, useState, useTransition } from "react";
import { BOARDS, OFFICE } from "@/domain/boards";
import { LIMITS } from "@/domain/validate";
import { sendReply } from "../actions";
import { shake, Submit } from "./motion";
import { toast } from "./toast";
import { FAILED } from "./util";

export function ReplyForm({ cid, parentId = null, official, onDone }: { cid: number; parentId?: number | null; official?: boolean; onDone?: () => void }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const id = useId();
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const box = e.currentTarget.querySelector("textarea");
    start(async () => {
      const error = await sendReply(cid, parentId, text, source).catch(() => FAILED);
      if (error) { shake(box); return setMsg(error); }
      setText("");
      setSource("");
      toast("Reply posted");
      onDone?.();
    });
  };
  return (
    <form className="d-cbox" onSubmit={send}>
      <label htmlFor={id} className="d-sr">{official ? "Your answer" : parentId ? "Your reply" : "Add a reply"}</label>
      <div className="d-row d-cbox-row">
        <textarea id={id} className="d-input" rows={1} maxLength={LIMITS.reply} autoFocus={!!onDone} placeholder={official ? "Write an answer" : parentId ? "Write a reply" : "Add a reply"} value={text} onChange={(e) => { setText(e.target.value); setMsg(""); }} />
        {(text.trim() || onDone) && <Submit className="d-btn d-btn-primary d-btn-sm" pending={pending} busy="Posting" disabled={!text.trim()}>Reply</Submit>}
        {onDone && <button type="button" className="d-btn d-btn-sm" onClick={onDone}>Cancel</button>}
      </div>
      {official && text.trim() && (
        <div className="d-field">
          <label className="d-label" htmlFor={`${id}s`}>Who is answering</label>
          <select id={`${id}s`} className="d-input" value={source} onChange={(e) => setSource(e.target.value)} aria-describedby={`${id}h`}>
            <option value="">Admin</option>
            {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{OFFICE[b.slug][0].toUpperCase() + OFFICE[b.slug].slice(1)}, passed on by an admin</option>)}
          </select>
          <p id={`${id}h`} className="d-help">Only name an office if this is what they told you.</p>
        </div>
      )}
      <p role="status" className="d-note">{msg}</p>
    </form>
  );
}
