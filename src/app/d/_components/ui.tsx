import Link from "next/link";
import type { ComponentType } from "react";
import type { IconProps } from "@phosphor-icons/react";
import {
  Buildings, Bus, Check, Detective, ForkKnife, GraduationCap, MagnifyingGlass, Megaphone,
  PaperPlaneTilt, Receipt, SealCheck, SealWarning, ShieldWarning, WifiHigh, X,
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

// Neutral tile: the glyph tells boards apart, not a colour.
export function BoardIcon({ slug, size = 28 }: { slug: BoardSlug; size?: number }) {
  const { Icon } = BOARD_META[slug];
  return (
    <span className="d-bi" style={{ width: size, height: size }} aria-hidden="true">
      <Icon size={Math.round(size * 0.62)} weight="fill" />
    </span>
  );
}

// One neutral avatar for everyone: per-user colours would hint at identity.
export function Avatar({ size = 28, round }: { size?: number; round?: boolean }) {
  return (
    <span className={`d-avatar${round ? " d-avatar-me" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <Detective size={Math.round(size * 0.65)} weight="fill" />
    </span>
  );
}

export function Flair({ status }: { status: Status }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className="d-flair">
      <Icon size={12} weight="bold" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function OfficialFlair() {
  return (
    <span className="d-flair d-flair-official">
      <SealCheck size={12} weight="fill" aria-hidden="true" />
      Official response
    </span>
  );
}

// Complaint number as a seal: red SealWarning when the integrity check fails.
export function SealBadge({ plate, bad }: { plate: number; bad?: boolean }) {
  const Icon = bad ? SealWarning : SealCheck;
  return (
    <span className="d-seal" data-bad={bad || undefined}>
      <Icon size={16} weight="fill" aria-hidden="true" />
      <span className="d-sr">{bad ? "Integrity check failed. Complaint number " : "Sealed. Complaint number "}</span>
      <span className="d-mono" aria-hidden="true">#{plate}</span>
    </span>
  );
}

type TrackC = Pick<Post, "status" | "timeline">;
const stepsOf = (c: TrackC): Status[] => ["submitted", "review", c.status === "rejected" ? "rejected" : "resolved"];
const eventOf = (c: TrackC, s: Status) => [...c.timeline].reverse().find((e) => e.status === s);

// Submitted -> Under review -> Resolved (or Rejected). Outlined icon = done, solid = current, hollow = not yet.
// card/mini: one row with the current step in words. full: every step with its timeline note.
export function StatusTrack({ c, variant = "card" }: { c: TrackC; variant?: "card" | "mini" | "full" }) {
  const steps = stepsOf(c);
  const cur = steps.indexOf(c.status);
  const state = (i: number) => (i < cur ? "done" : i === cur ? "now" : "next");
  const word = (i: number) => (i < cur ? "done" : i === cur ? "current step" : "not reached yet");

  if (variant === "full") {
    return (
      <ol className="d-track d-track-full" aria-label="Status history">
        {steps.map((s, i) => {
          const Icon = STATUS_ICON[s];
          const e = eventOf(c, s);
          return (
            <li key={s} data-state={state(i)}>
              <span className="d-tn" aria-hidden="true">{i <= cur && <Icon size={12} weight="bold" />}</span>
              <div className="d-tf">
                <p className="d-tf-t">{STATUS_LABEL[s]}<span className="d-sr">, {word(i)}</span></p>
                {e ? <p className="d-note">{shortDate(e.at)}</p> : <p className="d-note">Not yet</p>}
                {e?.note && <p className="d-muted">{e.note}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  const e = eventOf(c, c.status);
  return (
    <div className={`d-track d-track-${variant}`}>
      <ol className="d-track-row">
        {steps.map((s, i) => {
          const Icon = STATUS_ICON[s];
          return (
            <li key={s} data-state={state(i)} data-line={i < cur || undefined}>
              <span className="d-tn" aria-hidden="true">{i <= cur && <Icon size={variant === "mini" ? 9 : 12} weight="bold" />}</span>
              <span className="d-sr">{STATUS_LABEL[s]}, {word(i)}</span>
            </li>
          );
        })}
      </ol>
      <p className="d-track-now">{STATUS_LABEL[c.status]}{e ? ` · ${shortDate(e.at)}` : ""}</p>
    </div>
  );
}

export function Brand({ href = "/d" }: { href?: string }) {
  return (
    <Link href={href} className="d-brand" aria-label="Try To Complaint">
      <span className="d-glyph" aria-hidden="true"><Megaphone size={16} weight="fill" /></span>
      <span className="d-brand-name">Try To Complaint</span>
    </Link>
  );
}
