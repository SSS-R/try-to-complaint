"use client";
import { useState } from "react";
import { UsersThree } from "@phosphor-icons/react/dist/ssr";
import { VaultInspector } from "./vault";
import type { StoredRecord } from "@/mock/data";

export function MeToo({ count }: { count: number }) {
  const [on, setOn] = useState(false);
  return (
    <button type="button" className="btn btn-secondary metoo" aria-pressed={on} onClick={() => setOn(!on)}>
      <UsersThree size={20} aria-hidden /> Me too, {count + (on ? 1 : 0)}
    </button>
  );
}

export function StoredToggle({ record, startOpen = false }: { record: StoredRecord; startOpen?: boolean }) {
  const [show, setShow] = useState(startOpen);
  return (
    <div className="toggle-row">
      <button type="button" className="btn btn-secondary" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? "Hide what is stored" : "Show what is stored"}
      </button>
      {show && (
        <div className="ground">
          <VaultInspector record={record} />
        </div>
      )}
    </div>
  );
}

export function CodeInput({ id, value, onChange, error }: { id: string; value?: string; onChange?: (v: string) => void; error?: string }) {
  const [own, setOwn] = useState("");
  const v = value ?? own;
  return (
    <div className="field">
      <label htmlFor={id}>Authenticator code</label>
      <input
        id={id}
        className="input code-input"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={v}
        placeholder="000000"
        aria-invalid={!!error}
        aria-describedby={`${id}-h`}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, "");
          (onChange ?? setOwn)(d);
        }}
      />
      <p id={`${id}-h`} className={error ? "error" : "helper"} role={error ? "alert" : undefined}>
        {error ?? "6 digits from your authenticator app."}
      </p>
    </div>
  );
}
