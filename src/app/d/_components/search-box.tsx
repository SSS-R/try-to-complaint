"use client";
import { useRef } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { still } from "./motion";

// Clearing it lets the words drop away one after another while the hint falls into their place.
export function SearchBox({ q }: { q?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const clear = () => {
    const i = input.current!, g = ghost.current!;
    if (!still()) {
      g.style.transform = `translateX(${-i.scrollLeft}px)`;
      g.replaceChildren(...i.value.split(/(?<=\s)/).slice(0, 12).map((w) => Object.assign(document.createElement("span"), { textContent: w })));
      const gone = [...g.children].map((w, n) => w.animate([{}, { transform: "translateY(12px)", opacity: 0, filter: "blur(4px)" }], { duration: 320, delay: n * 35, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }).finished);
      Promise.allSettled(gone).then(() => g.replaceChildren());
      i.animate([{ transform: "translateY(-10px)", opacity: 0 }, {}], { duration: 320, delay: 80, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
    }
    i.value = "";
    i.focus();
  };
  return (
    <form role="search" action="/d/home" className="d-search">
      <MagnifyingGlass size={18} aria-hidden="true" />
      <label htmlFor="d-q" className="d-sr">Search complaints</label>
      <span className="d-search-in">
        <input ref={input} id="d-q" name="q" type="search" placeholder="Search complaints" autoComplete="off" maxLength={100} key={q} defaultValue={q} />
        <span ref={ghost} className="d-ghost" aria-hidden="true" />
      </span>
      <button type="button" className="d-iconbtn d-clear" aria-label="Clear search" onClick={clear}><X size={18} aria-hidden="true" /></button>
    </form>
  );
}
