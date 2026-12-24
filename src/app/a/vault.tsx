"use client";
import { useId, useState, type ReactNode } from "react";
import { ArrowsClockwise, CaretDown, CaretUp, CheckCircle, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import type { StoredRecord } from "@/mock/data";

function Chunk({ hex, i, n }: { hex: string; i: number; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="chunk">
      <p className="mono"><span className="sr">Chunk {i + 1} of {n}: </span>{open ? hex : `${hex.slice(0, 44)}...`}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <CaretUp weight="bold" /> : <CaretDown weight="bold" />}
        {open ? "Show less" : `Show all of chunk ${i + 1}`}
      </button>
    </li>
  );
}

// What is actually in the database row.
export function StoredFace({ record: r }: { record: StoredRecord }) {
  return (
    <div className="vf">
      <dl className="vf-grid">
        <div><dt>Table</dt><dd>{r.table}</dd></div>
        <div><dt>Algorithm</dt><dd>{r.algorithm}</dd></div>
        <div><dt>Key version</dt><dd>v{r.keyVersion}</dd></div>
        <div><dt>Key fingerprint</dt><dd className="mono">{r.keyFingerprint}</dd></div>
      </dl>
      <div>
        <p className="vf-h">Ciphertext, {r.chunks.length} {r.chunks.length === 1 ? "chunk" : "chunks"}</p>
        <ul className="chunks">{r.chunks.map((c, i) => <Chunk key={i} hex={c} i={i} n={r.chunks.length} />)}</ul>
      </div>
      <div>
        <p className="vf-h">MAC (HMAC)</p>
        <p className="mono">{r.mac}</p>
      </div>
      {r.macValid ? (
        <p className="verdict" data-ok="true" role="status">
          <CheckCircle size={24} weight="bold" aria-hidden="true" />
          <span>Integrity check passed. The stored content matches its MAC.</span>
        </p>
      ) : (
        <p className="verdict" data-ok="false" role="alert">
          <WarningOctagon size={24} weight="bold" aria-hidden="true" />
          <span>Integrity check failed. This record was changed outside the app.</span>
        </p>
      )}
    </div>
  );
}

// Flip control: the front is what the student reads, the back is what the server holds.
export function Vault({ record, front }: { record: StoredRecord; front: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button type="button" className="btn btn--ghost" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <ArrowsClockwise size={22} weight="bold" aria-hidden="true" />
        {open ? "Flip back to the plate" : "Flip to see what is stored"}
      </button>
      <div className="flip" id={id} data-open={open}>
        <div className="flip-inner">
          <div className="face face--front" inert={open}>{front}</div>
          <div className="face face--back" inert={!open}><StoredFace record={record} /></div>
        </div>
      </div>
    </div>
  );
}
