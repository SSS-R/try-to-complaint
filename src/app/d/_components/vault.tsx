"use client";
import { useEffect, useId, useState } from "react";
import { Lock, ShieldCheck, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import type { StoredRecord } from "@/mock/data";

export function Vault({ record, defaultOpen = false }: { record: StoredRecord; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [all, setAll] = useState(false);
  const id = useId();
  // The Vault pill on a post links to #vault: open the record when we land on it.
  useEffect(() => {
    const f = () => { if (location.hash === "#vault") setOpen(true); };
    f();
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return (
    <section id="vault" className="d-card d-pad d-vault" aria-label="Vault inspector">
      <div className="d-row" style={{ justifyContent: "space-between" }}>
        <h2 className="d-h2"><Lock size={18} style={{ verticalAlign: "-3px", marginRight: 6 }} aria-hidden="true" />Vault inspector</h2>
        <button type="button" className="d-btn d-btn-ghost d-btn-sm" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Hide sealed record" : "View sealed record"}
        </button>
      </div>
      {!open && <p className="d-note">See this record exactly as it sits in the database.</p>}
      {open && (
        <div id={id} className="d-vault-body">
          <dl className="d-kv">
            <dt>Table</dt><dd className="d-mono">{record.table}</dd>
            <dt>Algorithm</dt><dd className="d-mono">{record.algorithm}</dd>
            <dt>Key version</dt><dd className="d-mono">{record.keyVersion}</dd>
            <dt>Key fingerprint</dt><dd className="d-mono">{record.keyFingerprint}</dd>
            <dt>MAC</dt><dd className="d-mono" style={{ wordBreak: "break-all" }}>{record.mac}</dd>
          </dl>
          <div className="d-chunks">
            <div className="d-row" style={{ justifyContent: "space-between" }}>
              <span className="d-label">Ciphertext, {record.chunks.length} {record.chunks.length === 1 ? "chunk" : "chunks"}</span>
              <button type="button" className="d-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Truncate" : "Show full"}</button>
            </div>
            {record.chunks.map((c, i) => <div key={i} className="d-chunk"><code className={all ? undefined : "d-clamp"}>{c}</code></div>)}
          </div>
          {record.macValid ? (
            <p className="d-ok"><ShieldCheck size={20} aria-hidden="true" />Integrity check passed. The MAC matches the stored content.</p>
          ) : (
            <p className="d-fail"><WarningOctagon size={20} aria-hidden="true" />The MAC does not match the stored content.</p>
          )}
        </div>
      )}
    </section>
  );
}
