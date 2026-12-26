"use client";
import { useEffect, useRef, useState, type ComponentProps, type RefObject } from "react";

// Small transitions shared by the forms and buttons. Several are adapted from transitions.dev (see CREDITS.md).
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The value before the last change, and how many changes there were. 0 means nothing has moved yet, so nothing plays on load.
function useLast<T>(now: T) {
  const [s, set] = useState({ now, old: now, n: 0 });
  if (s.now !== now) set({ now, old: s.now, n: s.n + 1 });
  return s;
}

// Text that changes in place: the old words leave upwards, the new ones follow. Both share one grid cell, so a button keeps its width.
export function Swap({ text, busy }: { text: string; busy?: boolean }) {
  const { old, n } = useLast(text);
  return (
    <span className="d-swap">
      <span key={n} className={n ? "d-swap-in" : undefined}><span className={busy ? "d-shimmer" : undefined}>{text}</span></span>
      {n > 0 && <span key={`old${n}`} className="d-swap-out" aria-hidden="true">{old}</span>}
    </span>
  );
}

export function Submit({ pending, busy, children, className = "d-btn d-btn-primary", disabled, ...rest }: { pending: boolean; busy: string; children: string } & Omit<ComponentProps<"button">, "children">) {
  return <button {...rest} className={className} disabled={pending || disabled}><Swap text={pending ? busy : children} busy={pending} /></button>;
}

// A count where only the digits that changed move: up when it grows, down when it shrinks.
export function Count({ n: now }: { n: number }) {
  const { old, n } = useLast(now);
  const a = String(old), b = String(now);
  return (
    <span className="d-num" style={{ "--dir": now < old ? -1 : 1 } as React.CSSProperties}>
      <span className="d-sr">{b}</span>
      {[...b].map((d, i) => {
        const was = a[i + a.length - b.length] ?? "", moved = n > 0 && was !== d;
        return (
          <span key={`${b.length - i}-${moved ? n : ""}`} className="d-digit" aria-hidden="true">
            <span className={moved ? "d-digit-in" : undefined}>{d}</span>
            {moved && was && <span className="d-digit-out">{was}</span>}
          </span>
        );
      })}
    </span>
  );
}

export function shake(...els: (Element | null | undefined)[]) {
  if (still()) return;
  const x = (n: number, offset?: number) => ({ transform: `translateX(${n}px)`, offset, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  els.forEach((el) => el?.animate([x(0), x(6, 0.29), x(-6, 0.57), x(4, 0.79), x(0)], 280));
}

// Runs once for each new result of a form. Next.js keeps earlier pages alive, and a plain effect would run again on coming back.
export function useAfter(state: unknown, run: () => void) {
  const seen = useRef(state);
  useEffect(() => {
    if (seen.current === state) return;
    seen.current = state;
    run();
  });
}

// After a form comes back with errors: focus the first wrong field and shake all of them.
// `whole` is for errors that belong to no single field, such as a wrong password: then every field shakes.
export function useErrors(form: RefObject<HTMLElement | null>, state: unknown, whole = false) {
  useAfter(state, () => {
    const bad = form.current?.querySelectorAll<HTMLElement>("[aria-invalid]") ?? [];
    bad[0]?.focus();
    shake(...(bad.length || !whole ? bad : (form.current?.querySelectorAll(".d-input") ?? [])));
  });
}
