"use client";
import { useEffect } from "react";

export type Mode = "auto" | "light" | "dark";
export type Dark = "night" | "midnight";
export const MODE_KEY = "ttc-theme-mode";
export const DARK_KEY = "ttc-dark-theme";
const Q = "(prefers-color-scheme: dark)";
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

// Same logic as the inline boot script in layout.tsx (which must run before paint).
export function applyTheme() {
  const m = get(MODE_KEY);
  const dark = m === "dark" || (m !== "light" && matchMedia(Q).matches);
  document.querySelector(".dir-d")?.setAttribute("data-theme", dark ? (get(DARK_KEY) === "midnight" ? "midnight" : "night") : "light");
}

export function setPref(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
  applyTheme();
  dispatchEvent(new Event("ttc-theme"));
}

// "mode|dark|systemDark" as one primitive so useSyncExternalStore snapshots stay stable.
export const snapshot = () => `${get(MODE_KEY) ?? "auto"}|${get(DARK_KEY) ?? "night"}|${matchMedia(Q).matches ? 1 : 0}`;
export function subscribe(cb: () => void) {
  const q = matchMedia(Q);
  q.addEventListener("change", cb);
  addEventListener("ttc-theme", cb);
  addEventListener("storage", cb);
  return () => { q.removeEventListener("change", cb); removeEventListener("ttc-theme", cb); removeEventListener("storage", cb); };
}

// Keeps auto mode live on every page and syncs other tabs.
export function ThemeSync() {
  useEffect(() => {
    applyTheme();
    const q = matchMedia(Q);
    q.addEventListener("change", applyTheme);
    addEventListener("storage", applyTheme);
    return () => { q.removeEventListener("change", applyTheme); removeEventListener("storage", applyTheme); };
  }, []);
  return null;
}
