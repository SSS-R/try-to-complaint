import Link from "next/link";
import { Lock, SealCheck, ShieldCheck, Fingerprint } from "@phosphor-icons/react/dist/ssr";
import { COMPLAINTS } from "@/mock/data";
import { Plate } from "./plate";
import { StoredFace } from "./vault";

const sample = COMPLAINTS[0];

const FACTS = [
  { Icon: Lock, h: "Profile data", p: "Your profile details are sealed with RSA-OAEP." },
  { Icon: SealCheck, h: "Complaint text", p: "Complaints are sealed with EC-ElGamal on the P-256 curve." },
  { Icon: Fingerprint, h: "Tamper check", p: "Every record carries an HMAC. If a row is changed, the check fails and says so." },
  { Icon: ShieldCheck, h: "Sign-in", p: "Two steps: your password, then a code from your authenticator app." },
];

export default function Landing() {
  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <span className="brand disp wide"><span className="brand-mark">TTC</span> Try To Complaint</span>
          <Link href="/a/sign-in" className="btn btn--ghost" style={{ minHeight: "2.75rem" }}>Sign in</Link>
        </div>
      </header>
      <main>
        <div className="wrap hero">
          <div className="hero-plate">
            <Plate plate={sample.plate} status="submitted" size="hero" />
            <p className="note">Sample data. A real complaint gets its own number.</p>
          </div>
          <div className="hero-copy">
            <h1 className="disp h1">Your complaint gets a number, not your name.</h1>
            <p className="lead">Your text is sealed before it is stored. Follow it by plate number, not by name.</p>
            <div className="actions">
              <Link href="/a/sign-in" className="btn btn--primary">File a complaint</Link>
              <Link href="/a/sign-in" className="btn btn--ghost">Sign in</Link>
            </div>
          </div>
        </div>

        <section className="wrap section" aria-labelledby="how">
          <div className="split">
            <div>
              <h2 id="how" className="disp h2">How a complaint becomes a sealed plate</h2>
              <ol className="steps">
                <li>
                  <h3 className="disp h3 wide">Write</h3>
                  <p className="prose">Say it in Bangla or English. The form never asks who you are.</p>
                </li>
                <li>
                  <h3 className="disp h3 wide">Seal</h3>
                  <p className="prose">The text is encrypted with EC-ElGamal (P-256) and given an HMAC, so any later change can be detected.</p>
                </li>
                <li>
                  <h3 className="disp h3 wide">Plate</h3>
                  <p className="prose">The plate number is the only identity the complaint has. Flip the plate any time to see what is stored.</p>
                </li>
              </ol>
            </div>
            <div style={{ display: "grid", gap: "1rem" }}>
              <p className="prose">
                <strong>Complaint {sample.plate}</strong> reads &ldquo;{sample.title}&rdquo;. The database holds this instead:
              </p>
              <StoredFace record={sample.stored} />
              <p className="note">Sample data. The ciphertext shown is invented for this design round, not real encryption output.</p>
            </div>
          </div>
        </section>

        <section className="wrap section" aria-labelledby="protected">
          <h2 id="protected" className="disp h2">What is protected</h2>
          <ul className="facts">
            {FACTS.map(({ Icon, h, p }) => (
              <li key={h} className="rule">
                <Icon size={28} weight="bold" aria-hidden="true" />
                <h3 className="disp h3 wide" style={{ marginTop: ".5rem" }}>{h}</h3>
                <p className="prose">{p}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="wrap foot">
        <p><strong>Try To Complaint</strong> is for BRACU students.</p>
        <p className="note">An unofficial student project. It is not run by or affiliated with BRAC University. Sample data on this page is invented.</p>
      </footer>
    </>
  );
}
