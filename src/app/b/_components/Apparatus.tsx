"use client";
import { useId, useState } from "react";
import { CaretDown, CaretUp, CheckCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import type { StoredRecord } from "@/mock/data";

export default function Apparatus({ record, mark = "a", title = "Stored record", className = "" }: {
  record: StoredRecord; mark?: string; title?: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  return (
    <aside className={`app ${className}`} aria-label={title}>
      <p className="sc app-h"><span className="key" aria-hidden="true">{mark}</span>{title}</p>
      <dl>
        <div><dt>Algorithm</dt><dd>{record.algorithm}</dd></div>
        <div><dt>Key version</dt><dd>{record.keyVersion}</dd></div>
        <div><dt>Key fingerprint</dt><dd className="cipher">{record.keyFingerprint}</dd></div>
        <div>
          <dt>Ciphertext, {record.chunks.length} chunks</dt>
          <dd>
            <ol id={listId} className="cipher">
              {record.chunks.map((c, i) => (
                <li key={i} className={open ? "slide" : undefined}>{open ? c : `${c.slice(0, 28)}\u2026`}</li>
              ))}
            </ol>
            <button type="button" className="linkbtn" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
              {open ? <CaretUp size={16} aria-hidden="true" /> : <CaretDown size={16} aria-hidden="true" />}
              {open ? "Show less" : "Show all"}
            </button>
          </dd>
        </div>
        <div><dt>MAC</dt><dd className="cipher">{record.mac}</dd></div>
        <div>
          <dt>Integrity</dt>
          <dd>
            {record.macValid ? (
              <span className="good"><CheckCircle size={20} aria-hidden="true" />Verified</span>
            ) : (
              <span className="bad"><WarningCircle size={20} aria-hidden="true" />Failed. MAC does not match.</span>
            )}
          </dd>
        </div>
      </dl>
    </aside>
  );
}
