"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, PencilSimpleLine, ShieldCheck, UserCircle } from "@phosphor-icons/react/dist/ssr";

const TABS = [
  { href: "/c/home", label: "Home", Icon: House },
  { href: "/c/new", label: "New", Icon: PencilSimpleLine },
  { href: "/c/profile", label: "Profile", Icon: UserCircle },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const cur = (href: string) => (path === href ? "page" : undefined);
  return (
    <>
      <header className="topbar">
        <div className="wrap bar">
          <Link href="/c/home" className="brand">
            <span className="brand-mark"><ShieldCheck size={16} weight="bold" aria-hidden /></span>
            Try To Complaint
          </Link>
          <nav className="topnav" aria-label="Main">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} aria-current={cur(t.href)}>{t.label}</Link>
            ))}
          </nav>
          <Link href="/c/new" className="btn btn-primary">File a complaint</Link>
        </div>
      </header>
      <main className="wrap page">{children}</main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={cur(href)}>
            <Icon size={22} weight={path === href ? "fill" : "regular"} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
