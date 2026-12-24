import Link from "next/link";
import { TabNav } from "../tab-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <Link href="/a/home" className="brand disp wide">
            <span className="brand-mark">TTC</span> Try To Complaint
          </Link>
          <TabNav />
        </div>
      </header>
      <main className="wrap app-main">{children}</main>
    </>
  );
}
