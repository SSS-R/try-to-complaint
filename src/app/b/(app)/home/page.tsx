import Link from "next/link";
import { NotePencil, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { COMPLAINTS, boardName, type Complaint } from "@/mock/data";
import StatusKey from "../../_components/StatusKey";
import { fmt } from "../../_lib";

export const metadata = { title: "Home | Try To Complaint" };

function Row({ c }: { c: Complaint }) {
  return (
    <li>
      <Link href={`/b/c/${c.id}`} className="rowlink">
        <span className="sc soft">No. {c.plate}</span>
        <span className="rtitle">{c.title}</span>
        <span className="rmeta">
          <StatusKey status={c.status} />
          <span className="sc">{boardName(c.board)}</span>
          <span className="sc">{fmt(c.createdAt)}</span>
          <span style={{ display: "inline-flex", gap: "0.35rem", alignItems: "center" }}>
            <UsersThree size={18} aria-hidden="true" />{c.meToo} me too
          </span>
        </span>
      </Link>
    </li>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const empty = (await searchParams).empty === "1";
  const mine = empty ? [] : COMPLAINTS.filter((c) => c.mine);
  const others = COMPLAINTS.filter((c) => !c.mine);
  return (
    <div className="stack" style={{ maxWidth: "52rem" }}>
      <div className="head">
        <h1>My complaints</h1>
        <div className="actions">
          <Link href="/b/new" className="btn btn-primary"><NotePencil size={20} aria-hidden="true" />File a complaint</Link>
        </div>
      </div>
      {mine.length ? (
        <ul className="rows">{mine.map((c) => <Row key={c.id} c={c} />)}</ul>
      ) : (
        <div className="empty">
          <h3>Nothing filed yet.</h3>
          <p className="measure soft">A complaint you file appears here with its status, from Submitted to Resolved or Rejected.</p>
          <Link href="/b/new" className="btn btn-primary">File a complaint</Link>
        </div>
      )}
      <h2 style={{ paddingTop: "2rem" }}>Recent on campus</h2>
      <p className="sc soft">Sample data. Every complaint here is invented for the design round.</p>
      <ul className="rows">{others.map((c) => <Row key={c.id} c={c} />)}</ul>
    </div>
  );
}

// ponytail: mock pages block on params/searchParams; stream with <Suspense> once real data lands.
export const instant = false;
