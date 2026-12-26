"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Question } from "@phosphor-icons/react/dist/ssr";
import { BOARDS } from "@/domain/boards";
import { BoardIcon } from "./ui";

const SPOTS = [...BOARDS.map((b) => ({ href: `/d/new?board=${b.slug}`, name: b.name, icon: <BoardIcon slug={b.slug} /> })), { href: "/d/new", name: "Not sure", icon: <Question size={22} aria-hidden="true" /> }];

// Phone only. The plus splits into the boards like a drop of liquid, and the board you tap is already chosen in the form.
// The drops are a layer of their own under the real links, because the filter that joins them would blur the icons.
export function CreateTab() {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false); // nothing is in the page until a finger lands on the button
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const at = (i: number) => ({ "--c": i % 4, "--r": Math.floor(i / 4), "--k": i }) as React.CSSProperties;
  return (
    <>
      <button ref={button} type="button" className="d-tab d-tab-create" aria-expanded={open} aria-controls="d-fan" onPointerDown={() => setUsed(true)} onClick={() => { setUsed(true); setOpen(!open); }}>
        <span className="d-tab-plus"><Plus size={24} weight="bold" aria-hidden="true" /></span>Create
      </button>
      {used && (
        <div id="d-fan" className="d-fan" data-open={open || undefined}>
          <div className="d-fan-back" onClick={() => setOpen(false)} />
          <nav className="d-fan-in" aria-labelledby="d-fan-h">
            <h2 id="d-fan-h" className="d-ph2">What is it about?</h2>
            <div className="d-drops" aria-hidden="true">
              <svg width="0" height="0"><filter id="d-goo" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="7" /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" /></filter></svg>
              {SPOTS.map((s, i) => <i key={s.href} style={at(i)} />)}
              <i className="d-drop-0" />
            </div>
            <ul>{SPOTS.map((s, i) => <li key={s.href} style={at(i)}><Link href={s.href} onClick={() => setOpen(false)}><span>{s.icon}</span>{s.name}</Link></li>)}</ul>
          </nav>
        </div>
      )}
    </>
  );
}
