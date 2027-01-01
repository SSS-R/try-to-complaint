import type { Metadata } from "next";
import { AboutPage } from "../_components/about-page";

export const metadata: Metadata = { title: "How anonymity works: Try To Complaint" };
export const instant = false;

export default function Anonymity() {
  return (
    <AboutPage page="anonymity" lead="Other students and admins see your complaint, not who wrote it.">
      <section>
        <h2>When you post</h2>
        <p>Your complaint is saved without your username. While you&apos;re signed in, the site recognises the ones you wrote, so you can find them under My complaints and get answers in your inbox.</p>
        <p>US and reports don&apos;t show your name either.</p>
      </section>
      <section>
        <h2>What admins can do</h2>
        <p>They can answer a complaint, change its status or hide it. They aren&apos;t shown who posted it.</p>
      </section>
      <section>
        <h2>Keep in mind</h2>
        <p>Your own words can give you away, so leave out details only you would know. The time of a post can be a hint too.</p>
        <p>The server works with your complaints while you&apos;re signed in, so anonymity also depends on it being kept safe.</p>
      </section>
    </AboutPage>
  );
}
