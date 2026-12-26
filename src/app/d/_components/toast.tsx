"use client";
import { useEffect, useRef, useState } from "react";
import { Tick } from "./ui";

type Toast = { text: string; undo?: () => void };
const EVENT = "ttc-toast";

// Call it from anywhere. One toast at a time: a new one replaces the last.
export const toast = (text: string, undo?: () => void) => { dispatchEvent(new CustomEvent<Toast>(EVENT, { detail: { text, undo } })); };

// Lives in the layout. It waits while someone is pointing at it or has focused its button.
export function Toaster() {
  const [t, setT] = useState<Toast & { n: number }>();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wait = (ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), ms); };
  const hold = () => clearTimeout(timer.current);
  useEffect(() => {
    const show = (e: Event) => {
      const d = (e as CustomEvent<Toast>).detail;
      setT((old) => ({ ...d, n: (old?.n ?? 0) + 1 }));
      setOpen(true);
      wait(d.undo ? 8000 : 3500);
    };
    addEventListener(EVENT, show);
    return () => { removeEventListener(EVENT, show); clearTimeout(timer.current); };
  }, []);
  return (
    <div className="d-toasts" role="status">
      {t && (
        <div key={t.n} className="d-toast" data-open={open || undefined} onPointerEnter={hold} onPointerLeave={() => wait(2000)} onFocus={hold} onBlur={() => wait(2000)}>
          {!t.undo && <Tick />}{t.text}
          {t.undo && <button type="button" onClick={() => { t.undo?.(); setOpen(false); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}
