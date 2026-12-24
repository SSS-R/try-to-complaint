import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ComponentType, type ReactNode } from "react";
import type { IconProps } from "@phosphor-icons/react";
import {
  Bell, CaretUp, CheckCircle, FileText, Gavel, House, MagnifyingGlass, Plus, Question,
  Scroll, ShieldCheck, SidebarSimple, TrendUp, User,
} from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { countOpenReports } from "@/domain/admin";
import { BOARDS, boardName, type BoardSlug } from "@/domain/boards";
import type { Reader } from "@/auth/author";
import { countPosts, getInbox, listPosts } from "@/domain/complaints";
import { NavButton } from "./controls";
import { Avatar, BOARD_META, BoardIcon, Brand, StatusTrack } from "./ui";
import { homeHref, plural } from "./util";

const TRUE = [
  "No username is stored on a complaint. Even the site's own keys can't tell who wrote it.",
  "Text is sealed with EC-ElGamal on P-256, and your profile with RSA-OAEP.",
  "Every record carries an HMAC integrity seal.",
];

export type Nav = "home" | "popular" | "resolved" | "mine" | "new" | "profile" | "inbox" | "admin";

function Item({ href, Icon, label, on }: { href: string; Icon: ComponentType<IconProps>; label: string; on: boolean }) {
  return (
    <Link href={href} className="d-nav" aria-current={on ? "page" : undefined}>
      <Icon size={22} weight={on ? "fill" : "regular"} aria-hidden="true" />{label}
    </Link>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="d-sec">
      <summary><span>{title}</span><CaretUp size={14} weight="bold" className="d-chev" aria-hidden="true" /></summary>
      <div className="d-sec-in">{children}</div>
    </details>
  );
}

// Placeholder target for Rules / Privacy: the anonymity explainer is the only policy text that exists yet.
const POLICY = "/d#how";

function BellLink({ unread }: { unread: number }) {
  return (
    <Link href="/d/inbox" className="d-iconbtn d-bell" aria-label={`Inbox, ${unread} unread`}>
      <Bell size={22} aria-hidden="true" />
      {unread > 0 && <span className="d-badge" aria-hidden="true">{unread}</span>}
    </Link>
  );
}

// Shell parts that depend on who is asking. Each renders in its own <Suspense>, with the student version as the wait state.
async function InboxBell() {
  const me = await currentUser();
  if (me.admin) return null;
  return <BellLink unread={(await getInbox(me)).filter((n) => n.unread).length} />;
}

const NewButton = () => <Link href="/d/new" className="d-btn d-btn-primary d-btn-sm d-newbtn"><Plus size={16} weight="bold" aria-hidden="true" />New complaint</Link>;
const MineItem = ({ on }: { on: boolean }) => <Item href="/d/home?mine=1" Icon={FileText} label="My complaints" on={on} />;

async function StudentOnly({ children }: { children: ReactNode }) {
  return (await currentUser()).admin ? null : children;
}
async function MineOrAdmin({ nav }: { nav?: Nav }) {
  return (await currentUser()).admin ? <Item href="/d/admin" Icon={Gavel} label="Admin" on={nav === "admin"} /> : <MineItem on={nav === "mine"} />;
}

function Tab({ href, Icon, label, on }: { href: string; Icon: ComponentType<IconProps>; label: string; on: boolean }) {
  return <Link href={href} className="d-tab" aria-current={on ? "page" : undefined}><Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />{label}</Link>;
}
function StudentTabs({ nav }: { nav?: Nav }) {
  return (
    <>
      <Link href="/d/new" className="d-tab d-tab-create" aria-current={nav === "new" ? "page" : undefined}><span className="d-tab-sq" aria-hidden="true"><Plus size={24} weight="bold" /></span>Create</Link>
      <Tab href="/d/inbox" Icon={Bell} label="Inbox" on={nav === "inbox"} />
    </>
  );
}
async function MiddleTabs({ nav }: { nav?: Nav }) {
  return (await currentUser()).admin ? <Tab href="/d/admin" Icon={Gavel} label="Admin" on={nav === "admin"} /> : <StudentTabs nav={nav} />;
}

async function BoardCount({ board }: { board: BoardSlug }) {
  await connection();
  return <p className="d-note">{plural(await countPosts(board), "complaint", "complaints")} on this board</p>;
}

async function SidePanel() {
  const me = await currentUser();
  if (me.admin) {
    const n = await countOpenReports();
    return (
      <section className="d-panel" aria-labelledby="mc-h">
        <h2 id="mc-h" className="d-ph2">Moderation</h2>
        <p className="d-muted">{n ? `${plural(n, "post or reply is", "posts or replies are")} reported and waiting.` : "No open reports."}</p>
        <div><Link href="/d/admin/reports" className="d-lnk">View reports</Link></div>
      </section>
    );
  }
  return (
    <section className="d-panel" aria-labelledby="mc-h">
      <div className="d-panel-h"><h2 id="mc-h" className="d-ph2">Your complaints</h2><Link href="/d/home?mine=1" className="d-lnk">View all</Link></div>
      <MyComplaints me={me} />
    </section>
  );
}

async function MyComplaints({ me }: { me: Reader }) {
  const mine = await listPosts(me, { mine: true, sort: "new", limit: 3 });
  if (!mine.length) return <p className="d-note">You have not filed anything yet.</p>;
  return (
    <ul>
      {mine.map((c) => (
        <li key={c.id}>
          <Link href={`/d/c/${c.id}`} className="d-mine">
            <span className="d-mine-t">{c.title}</span>
            <StatusTrack c={c} variant="mini" />
            <span className="d-note">{plural(c.meToo + (c.meTooOn ? 1 : 0), "student", "students")}, {plural(c.replyCount, "reply", "replies")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Shell({ nav, board, aboutBoard, q, children }: { nav?: Nav; board?: BoardSlug; aboutBoard?: BoardSlug; q?: string; children: ReactNode }) {
  const inHome = nav === "home" || nav === "popular" || nav === "resolved" || nav === "mine";
  return (
    <div className="d-app">
      <header className="d-top">
        <Brand href="/d/home" />
        <form role="search" action="/d/home" className="d-search">
          <MagnifyingGlass size={18} className="d-mag" aria-hidden="true" />
          <label htmlFor="d-q" className="d-sr">Search complaints</label>
          <input id="d-q" name="q" type="search" placeholder="Search complaints" autoComplete="off" maxLength={100} key={q} defaultValue={q} />
        </form>
        <div className="d-top-r">
          <NavButton kind="search" className="d-iconbtn d-search-btn" label="Search"><MagnifyingGlass size={22} aria-hidden="true" /></NavButton>
          <Suspense fallback={<NewButton />}><StudentOnly><NewButton /></StudentOnly></Suspense>
          <Suspense fallback={<BellLink unread={0} />}><InboxBell /></Suspense>
          <Link href="/d/profile" className="d-me" aria-label="Profile"><Avatar size={32} round /></Link>
        </div>
      </header>

      <div className="d-body">
        <aside id="d-side" className="d-left" aria-label="Sidebar">
          <NavButton kind="menu" className="d-collapse-btn" label="Collapse or expand sidebar"><SidebarSimple size={20} aria-hidden="true" /></NavButton>
          <nav className="d-left-in" aria-label="Main">
            <Item href="/d/home" Icon={House} label="Home" on={nav === "home"} />
            <Item href="/d/home?sort=hot" Icon={TrendUp} label="Popular" on={nav === "popular"} />
            <Item href={homeHref({ sort: "resolved" })} Icon={CheckCircle} label="Resolved" on={nav === "resolved"} />
            <Suspense fallback={<MineItem on={nav === "mine"} />}><MineOrAdmin nav={nav} /></Suspense>
            <Section title="Boards">
              {BOARDS.map((b) => (
                <Link key={b.slug} href={homeHref({ board: b.slug })} className="d-nav" aria-current={board === b.slug ? "page" : undefined}>
                  <BoardIcon slug={b.slug} size={28} />{b.name}
                </Link>
              ))}
            </Section>
            <Section title="About">
              <Item href={POLICY} Icon={Scroll} label="Rules" on={false} />
              <Item href={POLICY} Icon={ShieldCheck} label="Privacy" on={false} />
              <Item href="/d#how" Icon={Question} label="How anonymity works" on={false} />
            </Section>
          </nav>
        </aside>

        <div className="d-content">
          <main id="main" className="d-main">{children}</main>
          <aside className="d-rail" aria-label="About">
            {aboutBoard && (
              <section className="d-panel" aria-labelledby="bp-h">
                <div className="d-bp">
                  <BoardIcon slug={aboutBoard} size={40} />
                  <h2 id="bp-h" className="d-bp-name">{boardName(aboutBoard)}</h2>
                </div>
                <p className="d-muted">{BOARD_META[aboutBoard].desc}</p>
                <Suspense fallback={<p className="d-note">Counting complaints</p>}><BoardCount board={aboutBoard} /></Suspense>
              </section>
            )}
            <Suspense fallback={<section className="d-panel"><p className="d-note">Loading</p></section>}><SidePanel /></Suspense>
            <section className="d-panel" aria-labelledby="ab-h">
              <h2 id="ab-h" className="d-ph2">How you stay anonymous</h2>
              <ul className="d-true">
                {TRUE.map((t) => <li key={t} className="d-muted"><ShieldCheck size={18} weight="fill" aria-hidden="true" />{t}</li>)}
              </ul>
            </section>
            <footer className="d-rfoot">
              <p><Link href={POLICY}>Rules</Link> <Link href={POLICY}>Privacy</Link> <Link href="/d#how">Accessibility</Link></p>
              <p>Test version with sample data. Unofficial, not run by BRAC University.</p>
              <p>Try To Complaint, 2026</p>
            </footer>
          </aside>
        </div>
      </div>

      {/* Phone only. Create is the primary action, so it is raised. */}
      <nav className="d-tabs" aria-label="Tabs">
        <Tab href="/d/home" Icon={House} label="Home" on={inHome} />
        <Suspense fallback={<StudentTabs nav={nav} />}><MiddleTabs nav={nav} /></Suspense>
        <Tab href="/d/profile" Icon={User} label="You" on={nav === "profile"} />
      </nav>
    </div>
  );
}
