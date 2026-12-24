import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { boardName, getComplaint } from "@/mock/data";
import Apparatus from "./_components/Apparatus";
import Masthead from "./_components/Masthead";

const MECHANISM = [
  { k: "A", h: "Profile data is sealed with RSA-OAEP", p: "Your username and email are stored as ciphertext." },
  { k: "B", h: "Complaint text is sealed with EC-ElGamal", p: "Written on the P-256 curve. No author is stored with it." },
  { k: "C", h: "Every record carries an HMAC check", p: "If a stored row is changed outside the app, the check fails and the content is withheld." },
  { k: "D", h: "Sign-in takes two steps", p: "A password, then a code from your authenticator app." },
];

export default function Landing() {
  const sample = getComplaint("c1247")!;
  return (
    <>
      <Masthead />
      <main>
        <div className="wrap hero">
          <div className="hero-rail" aria-hidden="true">
            <span className="key on">A</span>
            <span className="key">B</span>
            <span className="key">C</span>
          </div>
          <div className="stack">
            <h1>Say it. Your name stays out of it.</h1>
            <p className="measure">
              For BRACU students. Complaints are stored as ciphertext with no author attached, so nobody can trace one back to you.
            </p>
            <div className="actions">
              <Link href="/b/sign-in" className="btn btn-primary">File a complaint <ArrowRight size={20} aria-hidden="true" /></Link>
              <Link href="/b/sign-in" className="btn">Sign in</Link>
            </div>
            <p className="sc legend">
              <span><b>A</b>Submitted</span><span><b>B</b>Under review</span><span><b>C</b>Resolved</span>
            </p>
          </div>
          <aside className="app hero-note" aria-label="What is stored">
            <p className="sc">Stored, not written</p>
            <dl>
              <div><dt>Author</dt><dd>Not stored</dd></div>
              <div><dt>Text, first bytes</dt><dd className="cipher">{sample.stored.chunks[0].slice(0, 28)}{"\u2026"}</dd></div>
              <div><dt>Sample data</dt><dd>Record No. {sample.plate}</dd></div>
            </dl>
          </aside>
        </div>

        <section className="section" aria-labelledby="how">
          <div className="wrap">
            <h2 id="how">What is stored, and how it is sealed</h2>
            <ol className="keyed measure">
              {MECHANISM.map((m) => (
                <li key={m.k}>
                  <span className="key" aria-hidden="true">{m.k}</span>
                  <div><h3>{m.h}</h3><p className="soft">{m.p}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" aria-labelledby="sample">
          <div className="wrap">
            <h2 id="sample">A complaint, with its proof in the margin</h2>
            <div className="folio">
              <div className="col1 passage keyed-p stack">
                <p className="sc soft">Sample data. Filed on {boardName(sample.board)}, No. {sample.plate}.</p>
                <h3 style={{ fontSize: "1.75rem", fontWeight: 400, lineHeight: 1.25 }}>{sample.title}</h3>
                <p className="measure">{sample.body}<span className="key" aria-hidden="true">a</span></p>
                <p><Link href={`/b/c/${sample.id}`}>Open the full record</Link></p>
              </div>
              <Apparatus record={sample.stored} className="col2" title="Stored record" />
            </div>
          </div>
        </section>
      </main>
      <footer className="foot">
        <div className="wrap">
          <p>Try To Complaint is for BRACU students. Unofficial: not affiliated with BRAC University.</p>
          <p><Link href="/b/sign-in">Sign in</Link></p>
        </div>
      </footer>
    </>
  );
}
