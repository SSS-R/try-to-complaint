import type { Metadata } from "next";
import { Onest, JetBrains_Mono, Hind_Siliguri } from "next/font/google";
import "./c.css";

const onest = Onest({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-onest", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono", display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["500", "700"], variable: "--font-hind", display: "swap" });

export const metadata: Metadata = { title: "Try To Complaint" };

const CONTRACT = `<!--
THESIS: every privacy claim is followed by the real interface proving it. It refuses feature-card marketing.
OWN-WORLD: one neutral scale from #FAFAFA to #111 and one olive-lime accent (#A6C23F) used only as a fill. Proof panels sit on soft radial grounds with hairline borders. 12px radius, Onest 500/700, JetBrains Mono for data, Hind Siliguri for Bangla.
STORY: the student scrolls paired claims and proofs, learns exactly what is protected, and files with confidence.
FIRST VIEWPORT: left-aligned headline, short subline, File a complaint, and the live VaultInspector on a radial ground. Stacks on phone.
FORM: catalog challenger digital-design-canon-monochrome-product-marketing, fused; seed f1f05a74
-->`;

export default function CLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-c ${onest.variable} ${mono.variable} ${hind.variable}`}>
      <div hidden dangerouslySetInnerHTML={{ __html: CONTRACT }} />
      {children}
    </div>
  );
}
