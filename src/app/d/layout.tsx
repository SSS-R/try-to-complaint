import type { Metadata } from "next";
import { Hind_Siliguri, JetBrains_Mono, Onest } from "next/font/google";
import { ThemeSync } from "./_components/theme";
import "./d.css";

const onest = Onest({ subsets: ["latin"], weight: ["500", "700"], variable: "--d-onest" });
// Bangla only: Onest has no Bengali glyphs.
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["500", "700"], variable: "--d-hind" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--d-mono" });

export const metadata: Metadata = { title: "Try To Complaint: Board" };

const CONTRACT = `<!--
THESIS: complaints are public, anonymous threads on topic boards, and "Me too" lifts shared problems so admins see what affects most students. Refuses the private ticket nobody else sees.
OWN-WORLD: community-board feed patterns in direction C's look: black, white and greys only, Onest + JetBrains Mono, Hind Siliguri for Bangla, 12px radius hairline cards, status track and seal badge as signatures.
STORY: a student finds their problem already posted, adds a Me too or posts their own, watches the status track move, and trusts the board because every sealed record is one tap away.
FIRST VIEWPORT: desktop has top bar, sidebar, feed with board chips off and Hot / New / Resolved segmented control, and a rail. Phone has wordmark, search and bell, board chips, the segmented control, hairline cards, and bottom tabs (Home, Create, Inbox, You). Themes: light, night, midnight (AMOLED) via data-theme.
FORM: user-pinned direction (board feed), restyled in the look of direction C, monochrome; seed f1f05a74
-->`;

// Runs before paint, right after .dir-d opens; same logic as applyTheme() in _components/theme.tsx.
const BOOT = `(function(){try{var e=document.currentScript.parentElement,m=localStorage.getItem("ttc-theme-mode"),d=m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);e.setAttribute("data-theme",d?(localStorage.getItem("ttc-dark-theme")==="midnight"?"midnight":"night"):"light")}catch(x){}})()`;

export default function DLayout({ children }: LayoutProps<"/d">) {
  return (
    <div className={`dir-d ${onest.variable} ${hind.variable} ${mono.variable}`} data-theme="light" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <ThemeSync />
      <div hidden dangerouslySetInnerHTML={{ __html: CONTRACT }} />
      {children}
    </div>
  );
}
