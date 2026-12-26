import Link from "next/link";
import { Suspense, ViewTransition, type ComponentType, type ReactNode } from "react";
import type { IconProps } from "@phosphor-icons/react";
import {
  Buildings, Bus, Check, Detective, ForkKnife, GraduationCap, MagnifyingGlass, Megaphone,
  PaperPlaneTilt, Question, Receipt, Scroll, ShieldCheck, ShieldWarning, WifiHigh, X,
} from "@phosphor-icons/react/dist/ssr";
import { STATUS_LABEL, type BoardSlug, type Status } from "@/domain/boards";
import type { Post } from "@/domain/complaints";
import { shortDate } from "@/domain/time";

export const STATUS_ICON = { submitted: PaperPlaneTilt, review: MagnifyingGlass, resolved: Check, rejected: X };

export const BOARD_META: Record<BoardSlug, { Icon: ComponentType<IconProps>; desc: string }> = {
  facilities: { Icon: Buildings, desc: "Buildings, lifts, labs and classrooms." },
  academics: { Icon: GraduationCap, desc: "Courses, grading, labs and teaching." },
  transport: { Icon: Bus, desc: "University buses, routes and timings." },
  safety: { Icon: ShieldWarning, desc: "Lighting, security and harassment." },
  "fees-admin": { Icon: Receipt, desc: "Fees, waivers and office procedures." },
  cafeteria: { Icon: ForkKnife, desc: "Food, prices and hygiene." },
  "it-wifi": { Icon: WifiHigh, desc: "Wi-Fi, lab computers and online systems." },
};

export const ABOUT = [
  { key: "rules", href: "/d/rules", label: "Rules", Icon: Scroll },
  { key: "privacy", href: "/d/privacy", label: "Privacy", Icon: ShieldCheck },
  { key: "anonymity", href: "/d/anonymity", label: "How anonymity works", Icon: Question },
] as const;

export function BoardIcon({ slug, size = 22 }: { slug: BoardSlug; size?: number }) {
  const { Icon } = BOARD_META[slug];
  return <Icon size={size} className="d-bi" aria-hidden="true" />;
}

// One neutral avatar for everyone: per-user colours would hint at identity.
export function Avatar({ size = 28 }: { size?: number }) {
  return <span className="d-avatar" style={{ width: size, height: size }} aria-hidden="true"><Detective size={Math.round(size * 0.65)} weight="fill" /></span>;
}

export function StatusLine({ status }: { status: Status }) {
  const Icon = STATUS_ICON[status];
  return <span className="d-status"><Icon size={16} weight="bold" aria-hidden="true" />{STATUS_LABEL[status]}</span>;
}

type TrackC = Pick<Post, "status" | "timeline">;

// Submitted, Under review, Resolved (or Rejected), each with its date and the admin's note.
export function StatusHistory({ c }: { c: TrackC }) {
  const steps: Status[] = ["submitted", "review", c.status === "rejected" ? "rejected" : "resolved"];
  const cur = steps.indexOf(c.status);
  return (
    <ol className="d-track" aria-label="Status history">
      {steps.map((s, i) => {
        const Icon = STATUS_ICON[s], e = [...c.timeline].reverse().find((x) => x.status === s);
        return (
          <li key={s} data-state={i < cur ? "done" : i === cur ? "now" : "next"} aria-current={i === cur ? "step" : undefined}>
            <Icon size={18} weight={i === cur ? "bold" : "regular"} aria-hidden="true" />
            <strong>{STATUS_LABEL[s]}</strong>
            <span className="d-note">{e ? shortDate(e.at) : "Not yet"}</span>
            {e?.note && <p className="d-muted">{e.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// Two icons in one place. The button around it says which one shows (aria-pressed, aria-expanded, data-on or a checked box).
export const IconSwap = ({ children }: { children: [ReactNode, ReactNode] }) => <span className="d-isw" aria-hidden="true">{children}</span>;

// A tick that draws itself. `Done` is the large one for something finished.
export const Tick = () => <svg className="d-tick" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path pathLength="1" d="M5 12.5l5 5L19 7" /></svg>;
export const Done = () => <span className="d-done" aria-hidden="true"><Tick /></span>;

// For links that lead somewhere: a chevron that opens into an arrow when you point at the link.
export const Go = () => <svg className="d-go" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h9.5" /><path d="M8 4l4 4" /><path d="M8 12l4-4" /></svg>;

// A heading whose words arrive one after another.
export const Words = ({ children }: { children: string }) => children.split(" ").map((w, i) => <span key={i}>{i > 0 && " "}<span className="d-word" style={{ "--k": i } as React.CSSProperties}>{w}</span></span>);

// Grey shapes where the content will be, as [width, height, space above]. They stay invisible for the first moment, so a fast page never flashes them.
export type Bars = [width: string, height: number, space?: number][];
export const Skeleton = ({ bars, label }: { bars: Bars; label: string }) => (
  <div className="d-skel" role="status">
    <span className="d-sr">{label}</span>
    {bars.map(([width, height, marginTop = 8], i) => <i key={i} style={{ width, height, marginTop }} />)}
  </div>
);
const field: Bars = [["96px", 14, 22], ["100%", 46, 8]];
export const FORM_BARS: Bars = [["220px", 28, 0], ["70%", 14, 14], ...field, ...field, ...field];

// Waits with a skeleton, then lets the content sharpen into its place.
export const Load = ({ bars, label, children }: { bars: Bars; label: string; children: ReactNode }) => (
  <Suspense fallback={<ViewTransition exit="skel" default="none"><Skeleton bars={bars} label={label} /></ViewTransition>}>
    <ViewTransition enter="show" default="none">{children}</ViewTransition>
  </Suspense>
);

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="d-brand">
      <Megaphone size={24} weight="fill" aria-hidden="true" />
      Try To Complaint
    </Link>
  );
}
