import { Anek_Bangla, Hind_Siliguri, JetBrains_Mono } from "next/font/google";
import "./a.css";

const anek = Anek_Bangla({ subsets: ["bengali", "latin"], axes: ["wdth"], weight: "variable", variable: "--font-anek", display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

const contract = `<!--
THESIS: every complaint is a hand-painted number plate. The plate number is its only identity.
OWN-WORLD: Dhaka rickshaw plates and sign painting. Flat enamel only: plate white, bottle green, signal yellow, plate red, sign black. Thick border, inner pinstripe, 2px radius. Anek Bangla, Hind Siliguri, JetBrains Mono. No flowers, birds or portraits.
STORY: the student sees a complaint become a number, not a name, flips the plate to see the sealed ciphertext, and files one.
FIRST VIEWPORT: a big plate across the width, the headline under it, a yellow File a complaint button. On desktop the copy sits left and the plate right.
FORM: assigned direction 7 of grounded list, seed f1f05a74
-->`;

export default function ALayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-a ${anek.variable} ${hind.variable} ${mono.variable}`}>
      <div hidden dangerouslySetInnerHTML={{ __html: contract }} />
      {children}
    </div>
  );
}
