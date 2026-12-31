"use client";
import { hideContent, restoreContent } from "../admin/actions";
import { ConfirmButton, RunButton } from "./confirm";

export function HideButton({ cid, replyId = null, hidden, className }: { cid: number; replyId?: number | null; hidden: boolean; className?: string }) {
  const what = replyId === null ? "complaint" : "reply";
  if (hidden) return <RunButton label="Restore" className={className} run={() => restoreContent(cid, replyId)} />;
  return (
    <ConfirmButton
      label="Hide" className={className} title={`Hide this ${what}?`} go="Hide it" note="Reason"
      text={replyId === null ? "Students stop seeing it. Its author still does, together with your reason. You can restore it later." : "Students see that a reply was hidden, not what it said. You can restore it later."}
      run={(note) => hideContent(cid, replyId, note)}
    />
  );
}
