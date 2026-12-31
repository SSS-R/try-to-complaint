import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ComponentType, type ReactNode } from "react";
import type { IconProps } from "@phosphor-icons/react";
import {
  Bell as BellIcon, CaretUp, CheckCircle, FileText, Gavel, House, List, MagnifyingGlass, Plus,
  SidebarSimple, User, X,
} from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { countOpenReports } from "@/domain/admin";
import { BOARDS, STATUS_LABEL, boardName, type BoardSlug } from "@/domain/boards";
import type { Reader } from "@/auth/author";
import { countPosts, getInbox, listPosts, type Notice } from "@/domain/complaints";
import { getOffer } from "@/domain/votes";
import { Bell } from "./bell";
import { MobileDrawerBackdrop, NavButton, NavTip } from "./controls";
import { CreateTab } from "./create-tab";
import { IdleWatch } from "./idle-watch";
import { SearchBox } from "./search-box";
import { ABOUT, Avatar, BOARD_META, BoardIcon, Brand, Go, IconSwap, Skeleton } from "./ui";
import { homeHref, plural } from "./util";

export type Nav = "home" | "resolved" | "mine" | "new" | "profile" | "inbox" | "admin" | (typeof ABOUT)[number]["key"];

function Item({ href, Icon, label, on }: { href: string; Icon: ComponentType<IconProps>; label: string; on: boolean }) {
  return (
    <Link href={href} className="d-nav" aria-current={on ? "page" : undefined}>
      <Icon size={22} weight={on ? "fill" : "regular"} aria-hidden="true" /><span>{label}</span>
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

const BellLink = () => <Link href="/inbox" className="d-iconbtn" aria-label="Notifications"><BellIcon size={22} aria-hidden="true" /></Link>;

// Shell parts that depend on who is asking. Each renders in its own <Suspense>, with the student version as the wait state.
async function InboxBell() {
  const me = await currentUser();
  if (me.admin) return null;
  const [items, offer] = await Promise.all([getInbox(me), getOffer(me.id)]);
  const fresh = items.filter((n) => n.unread), asked = Boolean(offer && !offer.accepted);
  return (
    <Bell unread={fresh.length} offer={asked ? 1 : 0} newest={items[0]?.key}>
      {asked && <ul><Notification href="/inbox" icon={<Gavel size={22} aria-hidden="true" />} text="The admins want to make you an admin" more="Answer in your inbox." /></ul>}
      <Notifications title="New" items={fresh} />
      <Notifications title="Earlier" items={items.filter((n) => !n.unread).slice(0, Math.max(0, 5 - fresh.length))} />
      {!items.length && !asked && <p className="d-muted">Nothing yet. When an admin replies or the status of one of your complaints changes, it shows up here.</p>}
    </Bell>
  );
}
function Notifications({ title, items }: { title: string; items: Notice[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="d-note">{title}</h3>
      <ul>{items.map((n) => <Notification key={n.key} href={`/c/${n.post.id}`} icon={<BoardIcon slug={n.post.board} />} text={n.text} more={n.excerpt} ago={n.ago} />)}</ul>
    </div>
  );
}
function Notification({ href, icon, text, more, ago }: { href: string; icon: ReactNode; text: string; more?: string | null; ago?: string }) {
  return (
    <li>
      <Link href={href} className="d-pop-row">
        {icon}
        <span className="d-note-t"><strong>{text}</strong>{more && <span className="d-muted d-clamp">{more}</span>}{ago && <span className="d-note">{ago}</span>}</span>
      </Link>
    </li>
  );
}

const NewButton = () => <Link href="/new" className="d-btn d-btn-primary d-btn-sm d-newbtn"><Plus size={16} weight="bold" aria-hidden="true" />New complaint</Link>;
const MineItem = ({ on }: { on: boolean }) => <Item href="/home?mine=1" Icon={FileText} label="My complaints" on={on} />;

async function StudentOnly({ children }: { children: ReactNode }) {
  return (await currentUser()).admin ? null : children;
}
async function MineOrAdmin({ nav }: { nav?: Nav }) {
  return (await currentUser()).admin ? <Item href="/admin" Icon={Gavel} label="Admin" on={nav === "admin"} /> : <MineItem on={nav === "mine"} />;
}

function Tab({ href, Icon, label, on }: { href: string; Icon: ComponentType<IconProps>; label: string; on: boolean }) {
  return <Link href={href} className="d-tab" aria-current={on ? "page" : undefined}><Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />{label}</Link>;
}
function StudentTabs({ nav }: { nav?: Nav }) {
  return (
    <>
      {nav === "new"
        ? <Link href="/new" className="d-tab d-tab-create" aria-current="page"><span className="d-tab-plus" aria-hidden="true"><Plus size={24} weight="bold" /></span>Create</Link>
        : <CreateTab />}
      <Tab href="/inbox" Icon={BellIcon} label="Inbox" on={nav === "inbox"} />
    </>
  );
}
async function MiddleTabs({ nav }: { nav?: Nav }) {
  return (await currentUser()).admin ? <Tab href="/admin" Icon={Gavel} label="Admin" on={nav === "admin"} /> : <StudentTabs nav={nav} />;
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
        <div><Link href="/admin/reports" className="d-lnk">View reports<Go /></Link></div>
      </section>
    );
  }
  return (
    <section className="d-panel" aria-labelledby="mc-h">
      <div className="d-panel-h"><h2 id="mc-h" className="d-ph2">Your complaints</h2><Link href="/home?mine=1" className="d-lnk">View all<Go /></Link></div>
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
          <Link href={`/c/${c.id}`} className="d-mine">
            <strong>{c.title}</strong>
            <span className="d-note">{STATUS_LABEL[c.status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Shell({ nav, board, aboutBoard, q, children }: { nav?: Nav; board?: BoardSlug; aboutBoard?: BoardSlug; q?: string; children: ReactNode }) {
  const inHome = nav === "home" || nav === "resolved" || nav === "mine";
  return (
    <div className="d-app">
      <IdleWatch />
      <header className="d-top">
        <NavButton kind="drawer" className="d-iconbtn d-burger-btn" label="Menu"><IconSwap><List size={22} /><X size={22} /></IconSwap></NavButton>
        <Brand href="/home" />
        <SearchBox q={q} />
        <div className="d-top-r">
          <NavButton kind="search" className="d-iconbtn d-search-btn" label="Search"><IconSwap><MagnifyingGlass size={22} /><X size={22} /></IconSwap></NavButton>
          <Suspense fallback={<NewButton />}><StudentOnly><NewButton /></StudentOnly></Suspense>
          <Suspense fallback={<BellLink />}><InboxBell /></Suspense>
          <Link href="/profile" className="d-me" aria-label="Profile"><Avatar size={32} /></Link>
        </div>
      </header>

      <div className="d-body">
        <MobileDrawerBackdrop />
        <aside id="d-side" className="d-left" aria-label="Sidebar">
          <NavButton kind="menu" className="d-iconbtn d-collapse-btn" label="Collapse or expand sidebar"><SidebarSimple size={20} aria-hidden="true" /></NavButton>
          <nav className="d-left-in" aria-label="Main">
            <Item href="/home" Icon={House} label="Home" on={nav === "home"} />
            <Item href={homeHref({ sort: "resolved" })} Icon={CheckCircle} label="Resolved" on={nav === "resolved"} />
            <Suspense fallback={<MineItem on={nav === "mine"} />}><MineOrAdmin nav={nav} /></Suspense>
            <Section title="Boards">
              {BOARDS.map((b) => (
                <Link key={b.slug} href={homeHref({ board: b.slug })} className="d-nav" aria-current={board === b.slug ? "page" : undefined}>
                  <BoardIcon slug={b.slug} /><span>{b.name}</span>
                </Link>
              ))}
            </Section>
            <Section title="About">
              {ABOUT.map((a) => <Item key={a.key} href={a.href} Icon={a.Icon} label={a.label} on={nav === a.key} />)}
            </Section>
          </nav>
          <NavTip />
        </aside>

        <div className="d-content">
          <main id="main" className="d-main">{children}</main>
          <aside className="d-rail" aria-label="About">
            {aboutBoard && (
              <section className="d-panel" aria-labelledby="bp-h">
                <h2 id="bp-h" className="d-ph2">{boardName(aboutBoard)}</h2>
                <p className="d-muted">{BOARD_META[aboutBoard].desc}</p>
                <Suspense fallback={<Skeleton bars={[["150px", 14, 0]]} label="Counting complaints" />}><BoardCount board={aboutBoard} /></Suspense>
              </section>
            )}
            <Suspense fallback={<Skeleton bars={[["130px", 16, 0], ["100%", 14, 22], ["40%", 12], ["90%", 14, 22], ["40%", 12]]} label="Loading your complaints" />}><SidePanel /></Suspense>
            <p className="d-note">Sample data. Unofficial, not run by BRAC University.</p>
          </aside>
        </div>
      </div>

      {/* Phone only. Create is the primary action, so it is raised. */}
      <nav className="d-tabs" aria-label="Tabs">
        <Tab href="/home" Icon={House} label="Home" on={inHome} />
        <Suspense fallback={<StudentTabs nav={nav} />}><MiddleTabs nav={nav} /></Suspense>
        <Tab href="/profile" Icon={User} label="You" on={nav === "profile"} />
      </nav>
    </div>
  );
}
