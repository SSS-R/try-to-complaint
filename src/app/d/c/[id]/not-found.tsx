import Link from "next/link";
import { ChatsCircle } from "@phosphor-icons/react/dist/ssr";
import { Shell } from "../../_components/shell";

export default function NotFound() {
  return (
    <Shell>
      <div className="d-empty">
        <ChatsCircle size={36} aria-hidden="true" />
        <h1 className="d-h2">This complaint isn&apos;t here</h1>
        <p className="d-muted">The number may be wrong, or its author withdrew it.</p>
        <Link href="/d/home" className="d-btn d-btn-primary">Back to the feed</Link>
      </div>
    </Shell>
  );
}
