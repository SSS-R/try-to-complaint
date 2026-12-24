import Link from "next/link";
import { ArrowRight, Tray, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { COMPLAINTS, boardName, type Complaint } from "@/mock/data";
import { Shell } from "../shell";
import { StatusLabel, fmtDate } from "../ui";
import { Info } from "@phosphor-icons/react/dist/ssr";

function Row({ c }: { c: Complaint }) {
  return (
    <li>
      <Link href={`/c/c/${c.id}`} className="item">
        <span className="item-title">{c.title}</span>
        <span className="meta">
          <StatusLabel status={c.status} />
          <span>{boardName(c.board)}</span>
          <span className="mono">#{c.plate}</span>
          <span>{fmtDate(c.createdAt)}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><UsersThree size={16} aria-hidden /> {c.meToo}</span>
        </span>
      </Link>
    </li>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const { empty } = await searchParams;
  const mine = empty === "1" ? [] : COMPLAINTS.filter((c) => c.mine);
  const recent = COMPLAINTS.filter((c) => !c.mine).slice(0, 4);
  return (
    <Shell>
      <div className="page-head inline">
        <div className="claim">
          <h1>My complaints</h1>
          <p>Only you can see which of these are yours. Others see a plate number.</p>
        </div>
        <Link href="/c/new" className="btn btn-primary">File a complaint <ArrowRight size={18} weight="bold" aria-hidden /></Link>
      </div>

      <div className="home-grid">
        <section className="group" aria-labelledby="mine-h">
          <h2 id="mine-h" style={{ fontSize: "1.25rem" }}>Your filed complaints</h2>
          {mine.length ? (
            <ul className="list">{mine.map((c) => <Row key={c.id} c={c} />)}</ul>
          ) : (
            <div className="empty">
              <span className="mark"><Tray size={24} aria-hidden /></span>
              <h3>You have not filed anything yet</h3>
              <p className="muted">Write it in Bangla or English. You get a plate number and can follow its status here.</p>
              <Link href="/c/new" className="btn btn-primary">File a complaint</Link>
            </div>
          )}
        </section>

        <section className="group" aria-labelledby="recent-h">
          <h2 id="recent-h" style={{ fontSize: "1.25rem" }}>Recent on campus</h2>
          <ul className="list">{recent.map((c) => <Row key={c.id} c={c} />)}</ul>
        </section>
      </div>
      <p className="sample"><Info size={16} aria-hidden /> Sample data. Every complaint on this page is invented.</p>
    </Shell>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
