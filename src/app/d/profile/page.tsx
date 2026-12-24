import { Suspense } from "react";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { profileRecord, recoveryLeft } from "@/auth/accounts";
import { currentSession, currentUser } from "@/auth/current-user";
import { countOthers } from "@/auth/sessions";
import { shortDate } from "@/domain/time";
import { signOut, signOutEverywhere } from "../account-actions";
import { DisplaySettings } from "../_components/display-settings";
import { Shell } from "../_components/shell";
import { plural } from "../_components/util";
import { Vault } from "../_components/vault";
import { PasswordForm, ProfileForm } from "./profile-form";

export default function Profile() {
  return (
    <Shell nav="profile">
      <div className="d-section" style={{ gap: 16 }}>
        <Suspense fallback={<p className="d-note">Opening your profile</p>}><Account /></Suspense>
        <DisplaySettings />
        <Suspense fallback={null}><Security /></Suspense>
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
  const [codes, others, record] = await Promise.all([recoveryLeft(me.id), countOthers(me.id, me.sessionId), profileRecord(me.id)]);
  return (
    <>
      <PasswordForm />
      <section className="d-card d-pad d-section">
        <h2 className="d-h2">Sign-in</h2>
        <p className="d-ok"><ShieldCheck size={20} aria-hidden="true" />Two-step sign-in is on.</p>
        <p className="d-help">{plural(codes, "recovery code", "recovery codes")} left. {others ? `Also signed in on ${plural(others, "other device", "other devices")}.` : "Not signed in anywhere else."}</p>
        <div className="d-row">
          <form action={signOut}><button className="d-btn d-btn-primary">Sign out</button></form>
          <form action={signOutEverywhere}><button className="d-btn d-btn-ghost">Sign out everywhere</button></form>
        </div>
      </section>
      <Vault record={record} />
    </>
  );
}
