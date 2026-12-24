import Link from "next/link";
import { ArrowRight, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { COMPLAINTS, ME, getComplaint } from "@/mock/data";
import { VaultInspector } from "./vault";
import { Reveal } from "./reveal";
import { CodeInput } from "./client";

const hero = getComplaint("c1247")!;
const sealed = getComplaint("c1239")!;
const tampered = getComplaint("c1228")!;

export default function Landing() {
  return (
    <>
      <header className="wrap bar">
        <Link href="/c" className="brand">
          <span className="brand-mark"><ShieldCheck size={16} weight="bold" aria-hidden /></span>
          Try To Complaint
        </Link>
        <Link href="/c/sign-in" className="btn btn-secondary" style={{ minHeight: 40 }}>Sign in</Link>
      </header>

      <main>
        <section className="wrap hero">
          <div className="hero-copy">
            <h1>File a complaint no one can trace to you.</h1>
            <p className="hero-sub">Your complaint is stored as ciphertext. Open any record and check what the database actually holds.</p>
            <div className="row">
              <Link href="/c/sign-in" className="btn btn-primary">File a complaint <ArrowRight size={18} weight="bold" aria-hidden /></Link>
              <Link href="/c/sign-in" className="btn btn-secondary">Sign in</Link>
            </div>
          </div>
          <div className="ground">
            <VaultInspector record={hero.stored} label={`Complaint ${hero.plate}`} />
          </div>
        </section>

        <section className="section">
          <div className="wrap split">
            <div className="claim">
              <h2>Your name is stored only as RSA-OAEP ciphertext.</h2>
              <p>Your profile record holds no readable name or email. Even someone who copies the whole database sees only this.</p>
            </div>
            <Reveal>
              <div className="ground"><VaultInspector record={ME.storedProfile} label="Your profile record" /></div>
            </Reveal>
          </div>
        </section>

        <section className="section">
          <div className="wrap stack">
            <div className="claim">
              <h2>Complaint text is sealed with EC-ElGamal on P-256.</h2>
              <p>What you write on the left is what the database keeps on the right. Only the sealed form is ever stored.</p>
            </div>
            <Reveal>
              <div className="pair">
                <div className="plain">
                  <span className="tag">What you wrote</span>
                  <h3>{sealed.title}</h3>
                  <p className="muted">{sealed.body}</p>
                </div>
                <div className="ground"><VaultInspector record={sealed.stored} label={`Complaint ${sealed.plate}`} /></div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section">
          <div className="wrap split flip">
            <div className="claim">
              <h2>If a stored record is edited, the check fails.</h2>
              <p>Each record carries a MAC. Change one byte in the database and the app withholds the content and says why.</p>
            </div>
            <Reveal>
              <div className="ground"><VaultInspector record={tampered.stored} label={`Complaint ${tampered.plate}`} /></div>
            </Reveal>
          </div>
        </section>

        <section className="section">
          <div className="wrap code-strip">
            <div className="claim">
              <h2>Sign-in takes two steps, every time.</h2>
              <p>A password, then a 6-digit code from your authenticator app. Try the code field.</p>
            </div>
            <Reveal>
              <div className="ground"><CodeInput id="demo-code" /></div>
              <p className="sample" style={{ paddingInline: 4 }}>Sample data. This field sends nothing.</p>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="wrap footer">
        <div className="row">
          <span>Try To Complaint, for BRACU students.</span>
          <span className="row" style={{ gap: 20 }}>
            <Link href="/c/sign-in" className="link">Sign in</Link>
            <Link href="/c/sign-in" className="link">File a complaint</Link>
          </span>
        </div>
        <p>Unofficial student project. Not affiliated with BRAC University. All {COMPLAINTS.length} records on this page are sample data.</p>
      </footer>
    </>
  );
}
