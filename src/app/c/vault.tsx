"use client";
import { useState } from "react";
import { Database, Info, ShieldCheck, ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import type { StoredRecord } from "@/mock/data";

export function VaultInspector({ record, label = "Stored record" }: { record: StoredRecord; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="vault">
        <div className="vault-head">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Database size={18} aria-hidden /> {label}
          </span>
          <span className="mono">table: {record.table}</span>
        </div>
        <div className="vault-body">
          <dl className="kv">
            <dt>Algorithm</dt>
            <dd>{record.algorithm}</dd>
            <dt>Key version</dt>
            <dd className="mono">v{record.keyVersion}</dd>
            <dt>Fingerprint</dt>
            <dd className="mono">{record.keyFingerprint}</dd>
          </dl>
          <div className="chunks">
            <span className="label" style={{ fontSize: "0.875rem", fontWeight: 700 }}>
              Ciphertext, {record.chunks.length} {record.chunks.length === 1 ? "chunk" : "chunks"}
            </span>
            {record.chunks.map((c, i) => (
              <code key={i} className={`chunk mono${open ? "" : " clamp"}`}>{c}</code>
            ))}
            <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? "Collapse ciphertext" : "Expand ciphertext"}
            </button>
          </div>
          <dl className="kv">
            <dt>MAC</dt>
            <dd className="mono" style={{ fontSize: "0.75rem", wordBreak: "break-all" }}>{record.mac}</dd>
          </dl>
        </div>
        {record.macValid ? (
          <div className="integrity" role="status">
            <span className="mark"><ShieldCheck size={18} weight="bold" aria-hidden /></span>
            <span><b>Integrity check passed.</b> <span className="muted">The MAC matches the stored record.</span></span>
          </div>
        ) : (
          <div className="integrity bad" role="alert">
            <span className="mark"><ShieldWarning size={18} weight="bold" aria-hidden /></span>
            <span>Integrity check failed. This record was changed outside the app.</span>
          </div>
        )}
      </div>
      <p className="sample"><Info size={16} aria-hidden /> Sample data. Ciphertext shown here is invented, not real encryption output.</p>
    </div>
  );
}
