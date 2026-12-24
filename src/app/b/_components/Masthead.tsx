import Link from "next/link";

export default function Masthead() {
  return (
    <header className="mast">
      <div className="wrap">
        <Link href="/b" className="brand">Try To Complaint</Link>
        <span className="sc soft">Sample data</span>
      </div>
    </header>
  );
}
