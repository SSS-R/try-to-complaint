"use client";
import { startTransition, useEffect, useRef, useState, type ComponentProps, type FormEvent, type RefObject } from "react";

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

// Sends a form by hand, because React empties it once its action is done, together with what was typed while waiting.
// Here only the fields nobody touched since sending go back to their saved value, or to empty. `keep` leaves those alone too.
// `err` hides a message once one of the named fields is typed in, or any field when none is named. The next answer shows it again.
export function useSend<S>(form: RefObject<HTMLElement | null>, state: S, action: (f: FormData) => void, keep = false) {
  const sent = useRef<{ el: HTMLFormElement; f: FormData }>(null); // until the answer comes
  const [typed, setTyped] = useState<{ state: S; names: string[] }>({ state, names: [] });
  const names = typed.state === state ? typed.names : []; // a new answer starts a new list
  useAfter(state, () => {
    const f = sent.current?.f;
    sent.current = null;
    if (keep || !f) return;
    form.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((el) => {
      if (f.get(el.name) === el.value) el.value = el.defaultValue;
    });
  });
  // The answer was another page. Next.js keeps this one in the document, so no password may stay in it.
  useEffect(() => () => { sent.current?.el.reset(); sent.current = null; }, []);
  return {
    err: (text: string | undefined, ...of: string[]) => ((of.length ? of.some((n) => names.includes(n)) : names.length) ? undefined : text),
    props: {
      action, // for a press before the page's code has loaded
      noValidate: true,
      onSubmit: (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        sent.current = { el: e.currentTarget, f };
        startTransition(() => action(f));
      },
      onInput: (e: FormEvent<HTMLFormElement>) => {
        const { name } = e.target as HTMLInputElement;
        if (!names.includes(name)) setTyped({ state, names: [...names, name] });
      },
    },
  };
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
