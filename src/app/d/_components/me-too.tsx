"use client";
import { startTransition, useOptimistic, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { HandHeart } from "@phosphor-icons/react/dist/ssr";
import { toggleMeToo } from "../actions";
import { FAILED, plural } from "./util";

// One tap, never a downvote. `count` is everyone else, so the number never double-counts the reader.
export function MeToo({ id, count, on: saved }: { id: number; count: number; on: boolean }) {
  const [on, setOn] = useOptimistic(saved);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotion();
  const pop = on && !reduce ? { scale: [1, 1.3, 1] } : { scale: 1 };
  const press = () => startTransition(async () => {
    setOn(!on);
    try {
      await toggleMeToo(id, !on);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  });
  return (
    <span className="d-mt">
      <button type="button" className="d-btn-sq d-metoo" aria-pressed={on} onClick={press}>
        <motion.span className="d-ic" initial={false} animate={pop} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
          <HandHeart size={18} weight={on ? "fill" : "regular"} aria-hidden="true" />
        </motion.span>
        Me too
      </button>
      {/* Wide screens get the sentence, phones just the number so the action row stays on one line. */}
      <span className="d-note d-mt-n d-mt-long">{on ? (count ? `You and ${plural(count, "other", "others")}` : "You") : plural(count, "student", "students")}</span>
      <span className="d-note d-mt-n d-mt-short" aria-hidden="true">{count + (on ? 1 : 0)}</span>
      <span role="status" className={failed ? "d-note" : "d-sr"}>{failed ? FAILED : ""}</span>
    </span>
  );
}
