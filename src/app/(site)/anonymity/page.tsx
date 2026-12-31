import type { Metadata } from "next";
import { AboutPage } from "../_components/about-page";

export const metadata: Metadata = { title: "How anonymity works: Try To Complaint" };
export const instant = false;

const WHO = [
  ["Other students", "The complaint and its number."],
  ["Admins", "The same. They can answer it or hide it, but not trace it."],
  ["Someone who copies the database", "Scrambled text, plus the board, status and dates."],
  ["Someone who also has every key the site holds", "The text of every post and every profile, but not which profile wrote which post."],
] as const;

export default function Anonymity() {
  return (
    <AboutPage page="anonymity" lead="The site can tell that a student wrote a complaint. It can't tell which one, and neither can we.">
      <section>
        <h2>What happens when you post</h2>
        <p>Your account has a random secret, locked with your password. Each complaint gets a one-time mark made from that secret, and no username.</p>
        <p>While you are signed in, your session recognises its own marks. That is how My complaints and your inbox work, and how the site can pause someone whose posts keep getting hidden without telling anyone who it is. To everyone else, two complaints by the same student look unrelated.</p>
        <p>US and reports work the same way: one per student, no name.</p>
      </section>
      <section>
        <h2>Who sees what</h2>
        <dl className="d-facts">{WHO.map(([who, what]) => <div key={who}><dt>{who}</dt><dd>{what}</dd></div>)}</dl>
      </section>
      <section>
        <h2>What it can&apos;t hide</h2>
        <ul>
          <li><strong>Your own words.</strong> A detail only you would know can give you away.</li>
          <li><strong>Timing.</strong> The database keeps when a post was made and when each signed-in device was last active, and the server&apos;s request logs can hold addresses and times. If few people are online, that can be a hint.</li>
          <li><strong>A server someone else controls.</strong> Whoever took over the running server could watch a session while its student is signed in.</li>
        </ul>
      </section>
      <section>
        <h2>The methods</h2>
        <p>RSA-OAEP for profiles, ECC on P-256 for posts and replies, HMAC-SHA256 for marks and seals, PBKDF2 for passwords. We wrote all of it ourselves for a course project, and it has had no outside security review.</p>
      </section>
    </AboutPage>
  );
}
