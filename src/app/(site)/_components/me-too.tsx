"use client";
import { startTransition, useOptimistic, useState } from "react";
import { HandHeart } from "@phosphor-icons/react/dist/ssr";
import { toggleMeToo } from "../actions";
import { Count } from "./motion";
import { IconSwap } from "./ui";
import { FAILED } from "./util";

// One tap, never a downvote. `count` is everyone else, so the number never double-counts the reader.
export function MeToo({ id, count, on: saved }: { id: number; count: number; on: boolean }) {
  const [on, setOn] = useOptimistic(saved);
  const [failed, setFailed] = useState(false);
  const [joined, setJoined] = useState(0); // the ring plays once per press, never on load
  const press = () => {
    if (!on) setJoined((n) => n + 1);
    startTransition(async () => {
      setOn(!on);
      try {
        await toggleMeToo(id, !on);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  };
  return (
    <>
      <button type="button" className="d-btn-sq d-metoo" aria-pressed={on} onClick={press}>
        <IconSwap><HandHeart size={18} /><HandHeart size={18} weight="fill" /></IconSwap>
        Me too <Count n={count + (on ? 1 : 0)} />
        {joined > 0 && <span key={joined} className="d-ring" aria-hidden="true" />}
      </button>
      <span role="status" className={failed ? "d-note" : "d-sr"}>{failed ? FAILED : ""}</span>
    </>
  );
}
