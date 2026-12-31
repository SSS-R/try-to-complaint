"use client";
import { startTransition, useEffect, useState } from "react";
import { IDLE } from "@/auth/idle";
import { signOutIdle } from "../account-actions";
import { failed } from "./util";

const WARN = 20_000; // WCAG 2.2.1: at least 20 seconds to stay, with one simple action
const EVERY = 10_000; // between two messages to the server
const KEY = "ttc-active"; // shared by the tabs, so reading in one doesn't sign out the other
const ACTIVE = ["pointermove", "pointerdown", "click", "keydown", "input", "wheel", "touchmove"];

let told = 0; // when this tab last told the server that someone is here
const load = (page: string) => location.assign(page); // a full load on purpose: it also drops the pages kept in memory
const lastActive = () => Number(localStorage.getItem(KEY)) || 0;

// Signs out after a minute without a touch, a key or a mouse move. The server only sees requests, so typing has to be reported to it.
// The server keeps its own clock as well (sessions.ts), for tabs that are closed or asleep.
export function IdleWatch() {
  const [left, setLeft] = useState<number>();
  useEffect(() => {
    let gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      startTransition(() => signOutIdle().catch((e) => { failed(e); load("/sign-in?idle=1"); }));
    };
    const tick = () => {
      const now = Date.now(), last = lastActive(), idle = now - last;
      if (idle >= IDLE) return leave();
      setLeft(idle >= IDLE - WARN ? Math.ceil((IDLE - idle) / 1000) : undefined);
      if (last <= told || now - told < EVERY) return;
      told = now;
      fetch("/api/awake", { method: "POST" }).then((r) => { if (r.status === 401) load("/sign-in"); }, () => {});
    };
    const touch = () => {
      const now = Date.now(), idle = now - lastActive();
      if (idle >= IDLE) return leave(); // the computer was asleep: too late
      if (idle < 500) return;
      localStorage.setItem(KEY, String(now));
      setLeft(undefined);
    };
    localStorage.setItem(KEY, String(Date.now())); // opening a page counts
    const timer = setInterval(tick, 1000);
    ACTIVE.forEach((e) => addEventListener(e, touch, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      ACTIVE.forEach((e) => removeEventListener(e, touch, { capture: true }));
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  if (left === undefined) return null;
  return (
    <div className="d-toasts">
      <p className="d-sr" role="alert">You will be signed out in 20 seconds unless you do something.</p>
      <div className="d-toast" data-open><span className="d-count" aria-hidden="true">Signing out in {left} s</span><button type="button">Stay signed in</button></div>
    </div>
  );
}
