"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bell as BellIcon } from "@phosphor-icons/react/dist/ssr";
import { seenInbox } from "../actions";
import { Go } from "./ui";

// The bell and what drops out of it. The browser's own popover closes on Escape or a click elsewhere, and works before scripts load.
// `offer` = an unanswered question, which stays on the badge after looking. `newest` tells a new notification from the ones already seen.
export function Bell({ unread, offer, newest, children }: { unread: number; offer: number; newest?: string; children: ReactNode }) {
  const id = useId(); // not a fixed id: Next.js keeps earlier pages in the document, each with a bell of its own
  const pop = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState<string>();
  useEffect(() => { const p = pop.current; return () => p?.hidePopover(); }, []); // or it would still be open on coming back
  const n = (seen !== undefined && seen === newest ? 0 : unread) + offer;
  return (
    <>
      <button type="button" className="d-iconbtn" popoverTarget={id} aria-label={`Notifications, ${n} unread`}>
        <BellIcon size={22} aria-hidden="true" />
        {n > 0 && <span className="d-badge" aria-hidden="true">{n}</span>}
      </button>
      <section
        ref={pop} id={id} popover="auto" className="d-pop" aria-labelledby={`${id}-h`}
        onClick={(e) => { if ((e.target as Element).closest("a")) pop.current?.hidePopover(); }}
        onToggle={(e) => { if (e.newState === "open" && unread && seen !== newest) { setSeen(newest); seenInbox().catch(() => {}); } }}
      >
        <div className="d-panel-h"><h2 id={`${id}-h`} className="d-h2">Notifications</h2><Link href="/inbox" className="d-lnk">Open inbox<Go /></Link></div>
        {children}
      </section>
    </>
  );
}
