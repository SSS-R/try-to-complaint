import Link from "next/link";
import type { ReactNode } from "react";
import { currentSession } from "@/auth/current-user";
import { Shell } from "./shell";
import { ABOUT, Brand } from "./ui";

export function LandingHead() {
  return (
    <header className="d-lhead">
      <Brand />
      <nav className="d-lnav" aria-label="About">{ABOUT.map((a) => <Link key={a.key} href={a.href}>{a.label}</Link>)}</nav>
      <Link href="/d/sign-in" className="d-btn d-btn-sm">Sign in</Link>
    </header>
  );
}
export function LandingFoot() {
  return (
    <footer className="d-foot-l">
      <nav className="d-flinks" aria-label="Footer">{ABOUT.map((a) => <Link key={a.key} href={a.href}>{a.label}</Link>)}</nav>
      <p>An unofficial project by students. Not run by or affiliated with BRAC University.</p>
    </footer>
  );
}

// Rules, Privacy and How anonymity works. Signed in, they open inside the app with the sidebar; visitors get the plain page.
export async function AboutPage({ page, lead, children }: { page: (typeof ABOUT)[number]["key"]; lead: string; children: ReactNode }) {
  const inside = (await currentSession())?.stage === "full";
  const doc = (
    <article className={`d-doc${inside ? "" : " d-doc-out"}`}>
      <header><h1>{ABOUT.find((a) => a.key === page)!.label}</h1><p className="d-lead">{lead}</p></header>
      {children}
    </article>
  );
  return inside ? <Shell nav={page}>{doc}</Shell> : <div className="d-wrap"><LandingHead /><main>{doc}</main><LandingFoot /></div>;
}
