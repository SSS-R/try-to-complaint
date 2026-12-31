"use client";
import { WarningOctagon } from "@phosphor-icons/react/dist/ssr";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="d-wrap"><div className="d-empty" style={{ paddingTop: "20svh" }}>
      <WarningOctagon size={36} aria-hidden="true" />
      <h1 className="d-h2">We can&apos;t load this right now</h1>
      <p className="d-muted">The problem is on our side. Try again in a moment.</p>
      <button type="button" className="d-btn d-btn-primary" onClick={() => retry()}>Try again</button>
    </div></main>
  );
}
