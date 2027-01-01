import type { Metadata } from "next";
import Link from "next/link";
import { AboutPage } from "../_components/about-page";
import { Go } from "../_components/ui";

export const metadata: Metadata = { title: "Privacy: Try To Complaint" };
export const instant = false;

export default function Privacy() {
  return (
    <AboutPage page="privacy" lead="What the site keeps about you, and who can see it.">
      <section>
        <h2>What you give us</h2>
        <p>Your username, BRACU email, phone number and department are encrypted before they are stored. Your password is not stored, only a salted hash that can check it.</p>
      </section>
      <section>
        <h2>Who can see it</h2>
        <ul>
          <li><strong>Other students</strong> see none of it.</li>
          <li><strong>Admins</strong> see your username, role, the day you joined and whether the account is disabled. They don&apos;t see your email, phone, department or what you posted.</li>
          <li><strong>The server</strong> can read your details, so it can show them on your profile. While you&apos;re signed in, it also recognises the complaints you wrote.</li>
        </ul>
        <p><Link href="/anonymity" className="d-link">How anonymity works<Go /></Link></p>
      </section>
      <section>
        <h2>Emailed codes</h2>
        <p>When you sign up or change your email, a company called Resend delivers a code to your BRACU address. It sees the address, the code and the time, and keeps its logs for 30 days. It never gets your username or anything you post.</p>
      </section>
      <section>
        <h2>What isn&apos;t encrypted</h2>
        <p>A complaint&apos;s board, status, dates and US count, and each account&apos;s role and dates. The site sorts and filters by these.</p>
      </section>
      <section>
        <h2>Cookies and your browser</h2>
        <p>One cookie keeps you signed in. It ends after a minute without activity, or 12 hours at most. Your dark mode choice, the posts you hide and the time you were last active stay in your browser. There are no adverts or trackers.</p>
      </section>
      <section>
        <h2>Counting attempts</h2>
        <p>To stop guessing and unwanted emails, the site counts attempts by username, account, email and network address. All are scrambled before they are stored.</p>
      </section>
      <section>
        <h2>What you can&apos;t do yet</h2>
        <p>There is no button to delete an account. A forgotten password can&apos;t be reset, because it is what connects you to your own posts.</p>
      </section>
    </AboutPage>
  );
}
