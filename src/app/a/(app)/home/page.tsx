import Link from "next/link";
import { PlusCircle, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { COMPLAINTS, boardName, type Complaint } from "@/mock/data";
import { fmtDate } from "../../lib";
import { Plate } from "../../plate";

function Row({ c }: { c: Complaint }) {
  return (
    <li>
      <Link href={`/a/c/${c.id}`} className="item">
        <Plate plate={c.plate} status={c.status} size="sm" />
        <span className="item-body">
          <span className="item-title">{c.title}</span>
          <span className="meta">
            <span>{boardName(c.board)}</span>
            <span>{fmtDate(c.createdAt)}</span>
            <span style={{ display: "inline-flex", gap: ".3rem", alignItems: "center" }}><UsersThree size={16} weight="bold" aria-hidden="true" />Me too {c.meToo}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

function EmptyMine() {
  return (
    <div className="empty">
      <Plate size="md" />
      <div>
        <p className="disp h3">No complaints yet.</p>
        <p className="prose muted">When you file one, it gets a plate number and shows up here with its status.</p>
        <Link href="/a/new" className="btn btn--primary">File a complaint</Link>
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const empty = (await searchParams).empty === "1";
  const mine = empty ? [] : COMPLAINTS.filter((c) => c.mine);
  const others = COMPLAINTS.filter((c) => !c.mine);
  return (
    <>
      <div className="pagehead">
        <h1 className="disp h1">Home</h1>
        <Link href="/a/new" className="btn btn--primary"><PlusCircle size={24} weight="bold" aria-hidden="true" />File a complaint</Link>
      </div>
      <section className="block" aria-labelledby="mine">
        <h2 id="mine" className="disp h2">My complaints</h2>
        {mine.length ? <ul className="list">{mine.map((c) => <Row key={c.id} c={c} />)}</ul> : <EmptyMine />}
      </section>
      <section className="block" aria-labelledby="recent">
        <h2 id="recent" className="disp h2">Recent on campus</h2>
        <ul className="list">{others.map((c) => <Row key={c.id} c={c} />)}</ul>
        <p className="note">Sample data. These complaints are invented for the design round.</p>
      </section>
    </>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
