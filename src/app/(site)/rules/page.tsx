import type { Metadata } from "next";
import { AboutPage } from "../_components/about-page";

export const metadata: Metadata = { title: "Rules: Try To Complaint" };
export const instant = false;

export default function Rules() {
  return (
    <AboutPage page="rules" lead="For complaints and replies. Admins go by the same list.">
      <section>
        <h2>Write about the problem, not the person</h2>
        <p>Don&apos;t name anyone or describe them so closely that people can tell who it is. Name the office, course, room or route.</p>
      </section>
      <section><h2>Say what happened</h2><p>What, where and when. Leave out rumours.</p></section>
      <section><h2>No abuse and no threats</h2><p>Be angry about the problem, not at people.</p></section>
      <section><h2>Look before you post</h2><p>If it is already on the board, press US. One complaint with many students behind it beats ten copies.</p></section>
      <section><h2>Keep it to campus</h2><p>No adverts, jokes or spam.</p></section>
      <section>
        <h2>If a post breaks a rule</h2>
        <p>Report it. An admin hides it or leaves it up, without seeing who reported it or who wrote it. The author can still open a hidden complaint.</p>
        <p>If three of your posts or replies are hidden within 30 days, you can&apos;t post or reply for 7 days. You can still read, press US and report. If an admin restores one, it stops counting. Nobody sees who is paused.</p>
      </section>
      <section>
        <h2>If you change your mind</h2>
        <p>You can edit or withdraw a complaint until an admin starts on it. Withdrawing deletes it for good, with its replies and its US count.</p>
      </section>
      <section>
        <h2>If you are in danger</h2>
        <p>Don&apos;t wait for an answer here. Contact campus security, or call 999.</p>
      </section>
    </AboutPage>
  );
}
