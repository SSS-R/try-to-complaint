"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, DotsThreeVertical, EyeSlash, Flag, PencilSimple, ShareFat, Trash, X } from "@phosphor-icons/react/dist/ssr";
import { still, Swap } from "./motion";
import { ReportDialog } from "./report";
import { toast } from "./toast";
import { IconSwap } from "./ui";
import { WithdrawDialog } from "./withdraw";

function setDrawer(app: HTMLElement, open: boolean) {
  app.toggleAttribute("data-drawer", open);
  app.querySelector(".d-burger-btn")?.setAttribute("aria-expanded", String(open));
}

// Next.js keeps the previous page hidden in the document, so look inside this page, never the whole document.
// The phone search row and mobile drawer are attributes on this page; the collapsed sidebar sits on the layout, so it lasts from page to page.
export function NavButton({ kind, className, label, children }: { kind: "menu" | "search" | "drawer"; className?: string; label: string; children?: ReactNode }) {
  function go(e: React.MouseEvent) {
    const a = e.currentTarget.closest<HTMLElement>(kind === "menu" ? ".dir-d" : ".d-app");
    if (!a) return;
    if (kind === "menu") a.toggleAttribute("data-collapsed");
    else if (kind === "drawer") {
      a.removeAttribute("data-search"); // the drawer would cover the search row
      setDrawer(a, !a.hasAttribute("data-drawer"));
    } else {
      setDrawer(a, false);
      a.toggleAttribute("data-search");
      a.querySelector<HTMLElement>("#d-q")?.focus();
    }
  }
  return <button type="button" className={className} aria-label={label} aria-controls={kind === "search" ? "d-q" : "d-side"} aria-expanded={kind === "drawer" ? false : undefined} onClick={go}>{children}</button>;
}

// Closes the mobile left-pane drawer when tapping outside it, pressing Escape, following a link, or leaving the page.
export function MobileDrawerBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const app = ref.current?.closest<HTMLElement>(".d-app");
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !app.hasAttribute("data-drawer")) return;
      setDrawer(app, false);
      app.querySelector<HTMLElement>(".d-burger-btn")?.focus();
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest("a[href], .d-drawer-back")) setDrawer(app, false);
    };
    addEventListener("keydown", onKey);
    app.addEventListener("click", onClick);
    return () => { removeEventListener("keydown", onKey); app.removeEventListener("click", onClick); setDrawer(app, false); };
  }, []);
  return <div ref={ref} className="d-drawer-back" aria-hidden="true" />;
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
  const [used, setUsed] = useState(false); // the list joins the page on the first press, then stays so it can close smoothly
  const box = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reporting = useRef<HTMLDialogElement>(null);
  const key = `ttc-hidden-${id}`;
  const hide = () => { const a = box.current?.closest("article"); if (a) a.hidden = true; };
  // The post drops out of the feed, then the ones below close the gap.
  const drop = async () => {
    const a = box.current?.closest("article");
    if (!a) return;
    const quiet = still();
    const below: Element[] = [];
    for (let n = a.nextElementSibling; n; n = n.nextElementSibling) below.push(n);
    const before = below.map((n) => n.getBoundingClientRect().top);
    if (!quiet) await a.animate([{}, { transform: "translateY(36px) rotate(0.6deg)", opacity: 0, filter: "blur(5px)" }], { duration: 220, easing: "cubic-bezier(0.55, 0, 0.9, 0.5)" }).finished.catch(() => {});
    a.hidden = true;
    if (!quiet) below.forEach((n, i) => n.animate([{ transform: `translateY(${before[i] - n.getBoundingClientRect().top}px)` }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(0.77, 0, 0.175, 1)" }));
    toast("Post hidden", () => {
      sessionStorage.removeItem(key);
      a.hidden = false;
      if (!still()) a.animate([{ transform: "translateY(-12px)", opacity: 0, filter: "blur(4px)" }, {}], { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    });
  };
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
      <button type="button" className="d-iconbtn" aria-label={open ? "Close options" : "More options"} aria-haspopup="menu" aria-expanded={open} onClick={() => { setUsed(true); setOpen(!open); }}>
        <IconSwap><DotsThreeVertical size={20} weight="bold" /><X size={20} /></IconSwap>
      </button>
      {used && (
        <div className="d-menu-list" role="menu" data-open={open || undefined}>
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
            <button type="button" role="menuitem" onClick={() => { sessionStorage.setItem(key, "1"); setOpen(false); drop(); }}>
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
      className={text ? "d-tbtn" : "d-iconbtn"}
      aria-label={text ? undefined : "Share"}
      data-on={done || undefined}
      onClick={() => navigator.clipboard?.writeText(`${location.origin}/d/c/${id}`).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => toast("Your browser blocked copying the link"))}
    >
      {text ? <Swap text={done ? "Copied" : "Share"} /> : <IconSwap><ShareFat size={18} /><Check size={18} weight="bold" /></IconSwap>}
      <span role="status" className="d-sr">{done ? "Link copied" : ""}</span>
    </button>
  );
}

// Names the icons of the collapsed sidebar. One tooltip for all of them: it appears in place, then travels from icon to icon.
export function NavTip() {
  const tip = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t = tip.current!, side = t.parentElement!;
    const hide = () => t.setAttribute("data-off", "");
    const show = (e: Event) => {
      const a = (e.target as Element).closest<HTMLElement>(".d-nav");
      if (!a) return;
      t.toggleAttribute("data-jump", t.hasAttribute("data-off") || e.type === "focusin");
      t.textContent = a.textContent;
      const box = a.getBoundingClientRect();
      t.style.setProperty("--y", `${box.top - side.getBoundingClientRect().top + (box.height - t.offsetHeight) / 2}px`);
      t.removeAttribute("data-off");
    };
    side.addEventListener("pointerover", show);
    side.addEventListener("focusin", show);
    side.addEventListener("pointerleave", hide);
    side.addEventListener("focusout", hide);
    side.addEventListener("click", hide);
    return () => { side.removeEventListener("pointerover", show); side.removeEventListener("focusin", show); side.removeEventListener("pointerleave", hide); side.removeEventListener("focusout", hide); side.removeEventListener("click", hide); };
  }, []);
  return <span ref={tip} className="d-tip" data-off="" aria-hidden="true" />;
}

// Tells each row which edge the pointer crossed, so its fill can come and go that way.
export function FillList({ children }: { children: ReactNode }) {
  const edge = (e: React.PointerEvent) => {
    const a = (e.target as Element).closest("a");
    if (!a || a.contains(e.relatedTarget as Node | null)) return;
    const box = a.getBoundingClientRect();
    a.style.setProperty("--from", e.clientY < box.top + box.height / 2 ? "0%" : "100%");
  };
  return <ul className="d-blist" onPointerOver={edge} onPointerOut={edge}>{children}</ul>;
}
