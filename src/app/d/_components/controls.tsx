"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { DotsThreeVertical, EyeSlash, Flag, PencilSimple, ShareFat, Trash } from "@phosphor-icons/react/dist/ssr";
import { ReportDialog } from "./report";
import { WithdrawDialog } from "./withdraw";

// Next.js keeps the previous page hidden in the document, so look inside this page, never the whole document.
// Drives the shell with data attributes on .d-app (collapsed sidebar, phone search row).
export function NavButton({ kind, className, label, children }: { kind: "menu" | "search"; className?: string; label: string; children?: ReactNode }) {
  function go(e: React.MouseEvent) {
    const a = e.currentTarget.closest<HTMLElement>(".d-app");
    if (!a) return;
    if (kind === "menu") a.toggleAttribute("data-collapsed");
    else {
      a.toggleAttribute("data-search");
      a.querySelector<HTMLElement>("#d-q")?.focus();
    }
  }
  return <button type="button" className={className} aria-label={label} aria-controls={kind === "search" ? "d-q" : "d-side"} onClick={go}>{children}</button>;
}

// Hot / New / Resolved. Stays mounted across soft navigations, so the thumb slides.
export function Segmented({ items, active, label = "Sort" }: { items: { key: string; label: string; href: string }[]; active: string; label?: string }) {
  const i = Math.max(0, items.findIndex((s) => s.key === active));
  return (
    <nav className="d-seg" aria-label={label} style={{ "--i": i, "--n": items.length } as React.CSSProperties}>
      <span className="d-seg-thumb" aria-hidden="true" />
      {items.map((s) => <Link key={s.key} href={s.href} aria-current={s.key === active ? "true" : undefined}>{s.label}</Link>)}
    </nav>
  );
}

// The post menu: edit or withdraw your own open complaint, report someone else's, hide any post for this browser session.
export function PostMenu({ id, hideable, editable, reportable }: { id: number; hideable?: boolean; editable?: boolean; reportable?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reporting = useRef<HTMLDialogElement>(null);
  const key = `ttc-hidden-${id}`;
  const hide = () => { const a = box.current?.closest("article"); if (a) a.hidden = true; };
  useEffect(() => { if (hideable && sessionStorage.getItem(key)) hide(); }, [hideable, key]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  if (!hideable && !editable && !reportable) return null;
  return (
    <span className="d-menu" ref={box}>
      <button type="button" className="d-iconbtn" aria-label="More options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div className="d-menu-list" role="menu">
          {editable && (
            <>
              <Link href={`/d/c/${id}/edit`} role="menuitem" onClick={() => setOpen(false)}><PencilSimple size={18} aria-hidden="true" />Edit</Link>
              <button type="button" role="menuitem" onClick={() => { setOpen(false); dialog.current?.showModal(); }}>
                <Trash size={18} aria-hidden="true" />Withdraw
              </button>
            </>
          )}
          {reportable && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); reporting.current?.showModal(); }}>
              <Flag size={18} aria-hidden="true" />Report
            </button>
          )}
          {hideable && (
            <button type="button" role="menuitem" onClick={() => { sessionStorage.setItem(key, "1"); hide(); }}>
              <EyeSlash size={18} aria-hidden="true" />Hide this post
            </button>
          )}
        </div>
      )}
      {editable && <WithdrawDialog id={id} dialog={dialog} />}
      {reportable && <ReportDialog cid={id} dialog={reporting} />}
    </span>
  );
}

export function ShareButton({ id, text }: { id: number | string; text?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={text ? "d-tbtn" : "d-btn-sq d-sqicon"}
      aria-label={text ? undefined : "Share"}
      onClick={() => navigator.clipboard?.writeText(`${location.origin}/d/c/${id}`).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); })}
    >
      <ShareFat size={text ? 16 : 18} aria-hidden="true" />
      {text && "Share"}
      <span role="status" className="d-sr">{done ? "Link copied" : ""}</span>
    </button>
  );
}
