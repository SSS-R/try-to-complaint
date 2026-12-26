"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { STATUS_LABEL, type Status } from "@/domain/boards";
import { findSimilar } from "../actions";

// "Already posted?" Asks the server half a second after the typing stops.
export function Similar({ title }: { title: string }) {
  const [found, setFound] = useState<{ id: number; title: string; status: Status }[]>([]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => findSimilar(title).then((r) => { if (live) setFound(r); }, () => {}), 500);
    return () => { live = false; clearTimeout(t); };
  }, [title]);
  return (
    <div role="status">
      {found.length > 0 && (
        <div className="d-stack" style={{ paddingTop: 8 }}>
          <p className="d-label">Already posted? Press Me too there instead</p>
          <ul className="d-stack d-arrive">
            {found.map((c) => <li key={c.id}><Link href={`/d/c/${c.id}`} className="d-lnk">{c.title}</Link> <span className="d-note">{STATUS_LABEL[c.status]}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
