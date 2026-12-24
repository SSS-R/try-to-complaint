import Link from "next/link";
import type { Post } from "@/domain/complaints";
import { shortAgo } from "@/domain/time";
import { COMPLAINTS, type Complaint } from "@/mock/data";
import { PostCard } from "./_components/post-card";
import { Brand } from "./_components/ui";
import { countReplies } from "./_components/util";

// Visitors see invented posts here. Real ones are for signed-in students only.
const NOW = new Date("2026-12-13T12:00:00+06:00");
const sample = ({ plate, board, title, body, status, timeline, createdAt, meToo, replies, stored }: Complaint): Post => ({
  id: Number(plate), board, title, body, status, meToo, stored, meTooOn: false, edited: false, editable: false, reportable: false, hidden: false, hiddenAt: null, hiddenReason: null,
  timeline: timeline.map((e) => ({ at: `${e.at}+06:00`, status: e.status, note: e.note ?? null })),
  ago: shortAgo(`${createdAt}+06:00`, NOW), replyCount: countReplies(replies),
});

const HOW = [
  ["Your profile is sealed", <>Your username, email, phone and department are encrypted with <span key="a" className="d-code">RSA-OAEP</span> before they reach the database.</>],
  ["Your words are sealed", <>Post text is encrypted with <span key="b" className="d-code">EC-ElGamal</span> on the <span key="c" className="d-code">P-256</span> curve. A post carries a number, never a username.</>],
  ["Tampering is caught", <>Every stored record has an <span key="d" className="d-code">HMAC</span>. If a row is edited outside the app, the check fails and the content is withheld.</>],
  ["Sign-in takes two steps", <>A password, then a code from your authenticator app. A stolen password alone does not get anyone in.</>],
] as const;

export default function Landing() {
  const top = [...COMPLAINTS].sort((a, b) => b.meToo - a.meToo).slice(0, 3);
  return (
    <>
      <div className="d-wrap">
        <header className="d-lhead">
          <Brand />
          <Link href="/d/sign-in" className="d-navlink">Sign in</Link>
        </header>
        <main>
          <section className="d-hero">
            <div className="d-hero-copy">
              <h1>Your campus problems, out loud, without your name.</h1>
              <p>Post to a board the whole campus can read. Press Me too when it happens to you as well.</p>
              <div className="d-row">
                <Link href="/d/sign-up" className="d-btn d-btn-primary">Create an account</Link>
                <Link href="/d/home" className="d-btn d-btn-ghost">Browse boards</Link>
              </div>
            </div>
            <section aria-labelledby="top-h" className="d-section">
              <h2 id="top-h" className="d-h2">Most Me too on the board</h2>
              <div className="d-feed">{top.map((c) => <PostCard key={c.id} c={sample(c)} plain />)}</div>
              <p className="d-note">Sample data. These complaints are invented.</p>
            </section>
          </section>

          <section id="how" className="d-how" aria-labelledby="how-h">
            <h2 id="how-h">How anonymity is enforced</h2>
            <p className="d-muted" style={{ maxWidth: "60ch" }}>
              Not even the site&apos;s own keys can tell who wrote a complaint: only the student&apos;s own password can. Every record can be inspected exactly as it is stored.
            </p>
            <div className="d-how-grid">
              {HOW.map(([h, p]) => (
                <div key={h}><h3>{h}</h3><p>{p}</p></div>
              ))}
            </div>
            <div><Link href="/d/c/1247#vault" className="d-link">Open a sealed record</Link></div>
          </section>
        </main>
        <footer className="d-foot-l">
          Try To Complaint is an unofficial project for BRACU students. It is not run by or affiliated with BRAC University.
        </footer>
      </div>
    </>
  );
}
