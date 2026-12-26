import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart } from "@phosphor-icons/react/dist/ssr";
import { BOARDS } from "@/domain/boards";
import { COMPLAINTS, type Complaint } from "@/mock/data";
import { LandingFoot, LandingHead } from "./_components/about-page";
import { FillList } from "./_components/controls";
import { Crowd } from "./_components/crowd";
import { BOARD_META, BoardIcon, Go, IconSwap, StatusHistory, Words } from "./_components/ui";
import { homeHref } from "./_components/util";

export const metadata: Metadata = { title: "Try To Complaint" };

// Visitors see invented complaints here. Real ones are for signed-in students only.
const sample = (id: string) => COMPLAINTS.find((c) => c.id === id)!;
const track = ({ status, timeline }: Complaint) => ({ status, timeline: timeline.map((e) => ({ at: `${e.at}+06:00`, status: e.status, note: e.note ?? null })) });
const LOUD = sample("c1247"), DONE = sample("c1231");

const FACTS = [
  ["Your name stays off it", "A complaint is saved without a username."],
  ["Your details are encrypted", "So is everything you write."],
  ["Changes get noticed", "If someone edits a complaint behind the site's back, its text is withheld."],
  ["Sign-in takes two steps", "A stolen password alone isn't enough."],
] as const;

export default function Landing() {
  return (
    <>
      <div className="d-wrap"><LandingHead /></div>
      <main>
        <section className="d-hero">
          <div className="d-wrap d-hero-in">
            <div className="d-hero-copy d-arrive">
              <h1><Words>Your campus problems, out loud, without your name</Words></h1>
              <p className="d-lead">Post where the whole campus can read it. Press Me too when it happens to you as well.</p>
              <div className="d-row">
                <Link href="/d/sign-up" className="d-btn d-btn-primary">Create an account</Link>
                <Link href="/d/anonymity" className="d-btn">How anonymity works<Go /></Link>
              </div>
            </div>
            <div className="d-say">
              <article className="d-post">
                <h2 className="d-title">{LOUD.title}</h2>
                <p className="d-excerpt">{LOUD.body}</p>
                <div className="d-actions">
                  <label className="d-btn-sq d-metoo"><input type="checkbox" autoComplete="off" /><IconSwap><HandHeart size={18} /><HandHeart size={18} weight="fill" /></IconSwap>Me too</label>
                  <span className="d-note d-off">{LOUD.meToo} students</span>
                  <span className="d-note d-on">You and {LOUD.meToo} others</span>
                </div>
              </article>
              <p className="d-note"><span className="d-off">An invented example. Try it.</span><span className="d-on">You&apos;re in the crowd, and nobody can tell which one is you.</span></p>
            </div>
          </div>
          <Crowd />
        </section>

        <div className="d-wrap">
          <section className="d-lsec" aria-labelledby="ans-h">
            <div className="d-lsec-copy">
              <h2 id="ans-h" className="d-big">Answers happen in public too</h2>
              <p className="d-lead">Everyone can see where a complaint stands and what the admins said.</p>
            </div>
            <div className="d-say">
              <article className="d-post">
                <h3 className="d-title">{DONE.title}</h3>
                <StatusHistory c={track(DONE)} />
              </article>
              <p className="d-note">Also an invented example.</p>
            </div>
          </section>
        </div>

        <div className="d-band">
          <section className="d-wrap" aria-labelledby="anon-h">
            <div className="d-lsec">
              <div className="d-lsec-copy">
                <h2 id="anon-h" className="d-big">We can&apos;t look you up either</h2>
                <p className="d-lead">Not even the site&apos;s own keys can tell who wrote a complaint.</p>
                <div><Link href="/d/anonymity" className="d-link">What it can&apos;t hide<Go /></Link></div>
              </div>
              <dl className="d-facts">{FACTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
            </div>
          </section>
        </div>

        <div className="d-wrap">
          <section className="d-lsec d-lsec-wide" aria-labelledby="boards-h">
            <h2 id="boards-h" className="d-big">Pick a board and say it</h2>
            <FillList>
              {BOARDS.map((b) => (
                <li key={b.slug}><Link href={homeHref({ board: b.slug })}><BoardIcon slug={b.slug} size={28} /><strong>{b.name}</strong><span>{BOARD_META[b.slug].desc}</span></Link></li>
              ))}
            </FillList>
          </section>
          <LandingFoot />
        </div>
      </main>
    </>
  );
}
