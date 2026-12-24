"use client";
import { useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Check, CaretRight, GearSix, Moon, X } from "@phosphor-icons/react/dist/ssr";
import { DARK_KEY, MODE_KEY, setPref, snapshot, subscribe, type Dark, type Mode } from "./theme";

const DARKS: { key: Dark; label: string }[] = [{ key: "night", label: "Night" }, { key: "midnight", label: "Midnight (AMOLED)" }];

function Switch({ on, disabled, labelId, onChange }: { on: boolean; disabled?: boolean; labelId: string; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-labelledby={labelId} disabled={disabled} className="d-switch" onClick={() => onChange(!on)} />;
}

function Row({ Icon, id, label, sub, children }: { Icon: typeof Moon; id: string; label: string; sub?: string; children: ReactNode }) {
  return (
    <div className="d-srow">
      <Icon size={24} aria-hidden="true" />
      <div className="d-srow-t"><span id={id}>{label}</span>{sub && <span className="d-note">{sub}</span>}</div>
      {children}
    </div>
  );
}

export function DisplaySettings() {
  const [mode, dark, sys] = useSyncExternalStore(subscribe, snapshot, () => "auto|night|0").split("|") as [Mode, Dark, string];
  const isDark = mode === "dark" || (mode === "auto" && sys === "1");
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const current = DARKS.find((d) => d.key === dark)!.label;
  const close = () => ref.current?.close();
  return (
    <section className="d-card d-pad d-settings" aria-labelledby="disp-h" id="display">
      <h2 id="disp-h" className="d-ph2">Dark mode</h2>
      <Row Icon={GearSix} id={`${id}a`} label="Auto dark mode" sub="Follow device setting">
        <Switch on={mode === "auto"} labelId={`${id}a`} onChange={(v) => setPref(MODE_KEY, v ? "auto" : isDark ? "dark" : "light")} />
      </Row>
      <div className="d-srow" data-off={mode === "auto" || undefined}>
        <Moon size={24} aria-hidden="true" />
        <div className="d-srow-t"><span id={`${id}d`}>Dark mode</span></div>
        <Switch on={isDark} disabled={mode === "auto"} labelId={`${id}d`} onChange={(v) => setPref(MODE_KEY, v ? "dark" : "light")} />
      </div>
      <button type="button" className="d-srow d-srow-btn" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>
        <Moon size={24} weight="fill" aria-hidden="true" />
        <span className="d-srow-t"><span>Dark theme</span></span>
        <span className="d-muted">{current}</span>
        <CaretRight size={18} aria-hidden="true" />
      </button>
      <dialog ref={ref} className="d-sheet" aria-labelledby={`${id}t`} onClick={(e) => { if (e.target === ref.current) close(); }}>
        <div className="d-sheet-h">
          <h2 id={`${id}t`}>Dark theme</h2>
          <button type="button" className="d-iconbtn d-sheet-x" aria-label="Close" onClick={close}><X size={20} aria-hidden="true" /></button>
        </div>
        <div role="radiogroup" aria-labelledby={`${id}t`}>
          {DARKS.map(({ key, label }) => (
            <button key={key} type="button" role="radio" aria-checked={dark === key} className="d-opt" onClick={() => { setPref(DARK_KEY, key); close(); }}>
              {label}{dark === key && <Check size={24} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </dialog>
    </section>
  );
}
