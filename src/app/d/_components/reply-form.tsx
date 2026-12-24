"use client";
import { useId, useState, useTransition } from "react";
import { LIMITS } from "@/domain/validate";
import { sendReply } from "../actions";
import { FAILED } from "./util";

export function ReplyForm({ cid, parentId = null, official, onDone }: { cid: number; parentId?: number | null; official?: boolean; onDone?: () => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const id = useId();
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const error = await sendReply(cid, parentId, text).catch(() => FAILED);
      if (error) return setMsg(error);
      setText("");
      setMsg("Reply posted.");
      onDone?.();
    });
  };
  return (
    <form className="d-cbox" onSubmit={send}>
      <label htmlFor={id} className="d-sr">{official ? "Official response" : parentId ? "Your reply" : "Add a reply"}</label>
      <div className="d-row d-cbox-row">
        <textarea id={id} className="d-input" rows={1} maxLength={LIMITS.reply} autoFocus={!!onDone} placeholder={official ? "Write an official response" : parentId ? "Write a reply" : "Add a reply"} value={text} onChange={(e) => { setText(e.target.value); setMsg(""); }} />
        {(text.trim() || onDone) && <button className="d-btn d-btn-primary d-btn-sm" disabled={pending || !text.trim()}>{pending ? "Posting" : "Reply"}</button>}
        {onDone && <button type="button" className="d-btn d-btn-ghost d-btn-sm" onClick={onDone}>Cancel</button>}
      </div>
      <p role="status" className="d-note">{msg}</p>
    </form>
  );
}
