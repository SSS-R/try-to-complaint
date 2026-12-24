"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, PlusCircle, UserCircle } from "@phosphor-icons/react/dist/ssr";

const TABS = [
  { href: "/a/home", label: "Home", Icon: House },
  { href: "/a/new", label: "New", Icon: PlusCircle },
  { href: "/a/profile", label: "Profile", Icon: UserCircle },
];

export function TabNav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Primary">
      {TABS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className="tab" aria-current={path === href || (href === "/a/home" && path.startsWith("/a/c/")) ? "page" : undefined}>
          <Icon size={26} weight="bold" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
