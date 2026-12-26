import type { Metadata } from "next";
import { Hind_Siliguri, Onest } from "next/font/google";
import { ThemeSync } from "./_components/theme";
import { Toaster } from "./_components/toast";
import "./d.css";

const onest = Onest({ subsets: ["latin"], weight: ["500", "700"], variable: "--d-onest" });
// Bangla only: Onest has no Bengali glyphs.
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["500", "700"], variable: "--d-hind" });

export const metadata: Metadata = { title: "Try To Complaint: Board" };

const CONTRACT = `<!--
THESIS: complaints are public, anonymous threads on topic boards, and "Me too" lifts shared problems so admins see what affects most students. Refuses the private ticket nobody else sees.
OWN-WORLD: five solid greys, one typeface (Onest, with Hind Siliguri for Bangla), space instead of borders and dividers, words instead of pills, and a crowd of identical figures as the one picture.
STORY: a student finds their problem already posted, adds a Me too or posts their own, watches its status change, and trusts the board because the anonymity page says plainly what is and is not hidden.
FIRST VIEWPORT: desktop has top bar, sidebar, feed with board chips off and Hot / New / Resolved segmented control, and a rail. Phone has wordmark, search and bell, board chips, the segmented control, plain posts, and bottom tabs (Home, Create, Inbox, You). Themes: light, night, midnight (AMOLED) via data-theme.
FORM: user-pinned direction (board feed), monochrome and stripped back 2026-12-26; seed f1f05a74
-->`;

// Runs before paint, right after .dir-d opens; same logic as applyTheme() in _components/theme.tsx.
const BOOT = `(function(){try{var e=document.currentScript.parentElement,m=localStorage.getItem("ttc-theme-mode"),d=m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);e.setAttribute("data-theme",d?(localStorage.getItem("ttc-dark-theme")==="midnight"?"midnight":"night"):"light")}catch(x){}})()`;

export default function DLayout({ children }: LayoutProps<"/d">) {
  return (
    <div className={`dir-d ${onest.variable} ${hind.variable}`} data-theme="light" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <ThemeSync />
      <div hidden dangerouslySetInnerHTML={{ __html: CONTRACT }} />
      {children}
      <Toaster />
    </div>
  );
}
