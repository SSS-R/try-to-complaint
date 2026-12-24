import type { Metadata } from "next";
import { Courier_Prime, Tiro_Bangla } from "next/font/google";
import "./b.css";

const edition = Tiro_Bangla({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["bengali", "latin"],
  variable: "--font-edition",
  display: "swap",
});
const cipher = Courier_Prime({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-cipher",
  display: "swap",
});

export const metadata: Metadata = { title: "Try To Complaint" };

const CONTRACT = `<!--
THESIS: A complaint is set like a text in an annotated edition, and the proof lives in the margin beside the passage it seals.
OWN-WORLD: Iron-black ink, one rubric vermilion, a cool off-white page. Hairline rules, no radius. Tiro Bangla edition face, small-caps apparatus, Courier Prime ciphertext.
STORY: The student reads their complaint as a document of record, sees each privacy claim annotated with its proof, and files one.
FIRST VIEWPORT: Large title, one short paragraph, a vermilion key rail down the left edge, one outlined File a complaint control. A wide right margin on desktop.
FORM: catalog challenger rw-centre-rail-reference-setting, fused; seed f1f05a74
-->`;

export default function BLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-b ${edition.variable} ${cipher.variable}`}>
      <div hidden dangerouslySetInnerHTML={{ __html: CONTRACT }} />
      {children}
    </div>
  );
}
