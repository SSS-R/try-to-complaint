import Link from "next/link";
import { ChatsCircle } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <main className="d-wrap">
      <div className="d-empty" style={{ paddingTop: "20svh" }}>
        <ChatsCircle size={36} aria-hidden="true" />
        <h1 className="d-h2">This page isn&apos;t here</h1>
        <Link href="/d/home" className="d-btn d-btn-primary">Back to the feed</Link>
      </div>
    </main>
  );
}
