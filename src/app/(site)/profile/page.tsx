import Link from "next/link";
import { Suspense } from "react";
import { recoveryLeft } from "@/auth/accounts";
import { currentSession, currentUser } from "@/auth/current-user";
import { countOthers } from "@/auth/sessions";
import { shortDate } from "@/domain/time";
import { signOut, signOutEverywhere } from "../account-actions";
import { ConfirmButton } from "../_components/confirm";
import { DisplaySettings } from "../_components/display-settings";
import { Shell } from "../_components/shell";
import { ABOUT, FORM_BARS, Go, Load } from "../_components/ui";
import { plural } from "../_components/util";
import { PasswordForm, ProfileForm } from "./profile-form";

export default function Profile() {
  return (
    <Shell nav="profile">
      <div className="d-groups" style={{ paddingTop: 20 }}>
        <Load bars={FORM_BARS} label="Opening your profile"><Account /></Load>
        <DisplaySettings />
        <Suspense fallback={null}><Security /></Suspense>
        {/* Phones have no sidebar, so these links live here for them. */}
        <nav className="d-settings d-phone" aria-label="About this site">
          {ABOUT.map(({ key, href, label }) => (
            <Link key={key} href={href} className="d-srow d-srow-btn"><span className="d-srow-t">{label}</span><Go /></Link>
          ))}
        </nav>
      </div>
    </Shell>
  );
}

async function Account() {
  await currentUser();
  const { user } = (await currentSession())!;
  const { username, email, phone, department } = user;
  return <ProfileForm joined={shortDate(user.createdAt)} values={{ username, email, phone, department }} />;
}

async function Security() {
  const me = await currentUser();
  const [codes, others] = await Promise.all([recoveryLeft(me.id), countOthers(me.id, me.sessionId)]);
  return (
    <>
      <PasswordForm />
      <section className="d-section">
        <h2 className="d-h2">Sign-in</h2>
        {codes === 0 && <p><strong>You have no recovery codes left.</strong> If you lose your phone, you can&apos;t sign in.</p>}
        <p>{codes > 0 && `${plural(codes, "recovery code", "recovery codes")} left. `}{others ? `Also signed in on ${plural(others, "other device", "other devices")}.` : "Not signed in anywhere else."}</p>
        <div className="d-row">
          <form action={signOut}><button className="d-btn d-btn-primary">Sign out</button></form>
          <ConfirmButton label="Sign out everywhere" className="d-btn" title="Sign out everywhere?" text="Every device is signed out, this one too." go="Sign out" run={signOutEverywhere} />
        </div>
      </section>
    </>
  );
}
