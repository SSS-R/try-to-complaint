"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, NotePencil, UserCircle } from "@phosphor-icons/react/dist/ssr";

const ITEMS = [
  { href: "/b/home", label: "Home", Icon: House },
  { href: "/b/new", label: "New", Icon: NotePencil },
  { href: "/b/profile", label: "Profile", Icon: UserCircle },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="navk-wrap" aria-label="Main">
      <ul>
        {ITEMS.map(({ href, label, Icon }) => {
          const active = path === href || (href === "/b/home" && path.startsWith("/b/c/"));
          return (
            <li key={href}>
              <Link href={href} className="navk" aria-current={active ? "page" : undefined}>
                <span className="k"><Icon size={22} aria-hidden="true" /></span>
                <span className="sc">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
