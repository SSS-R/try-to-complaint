import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import QRCode from "qrcode";
import { currentSession } from "@/auth/current-user";
import { base32, unb64 } from "@/crypto/bytes";
import { Loading, PlainPage } from "../_components/plain-page";
import { EmailForm } from "./email-form";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Finish your account: Try To Complaint" };

export default function Setup({ searchParams }: PageProps<"/d/setup">) {
  return <PlainPage><Suspense fallback={<Loading />}><Step mail={searchParams.then((q) => q.mail)} /></Suspense></PlainPage>;
}

// First the emailed code, then the authenticator app.
async function Step({ mail }: { mail: Promise<string | string[] | undefined> }) {
  const s = await currentSession();
  const email = s?.stage === "setup" && !s.user.emailAt && s.user.email;
  return (
    <ViewTransition key={email ? "email" : "app"} enter="step" exit="step" default="none">
      {email ? <EmailForm email={email} failed={(await mail) === "failed"} /> : <App />}
    </ViewTransition>
  );
}

async function App() {
  const s = await currentSession();
  if (!s || s.stage === "code") redirect("/d/sign-in");
  // Already confirmed: the form stays on screen, because it may still be showing the recovery codes.
  if (s.stage === "full") return <SetupForm />;
  const secret = base32(unb64(s.user.totp));
  const link = `otpauth://totp/${encodeURIComponent(`Try To Complaint:${s.user.username}`)}?secret=${secret}&issuer=${encodeURIComponent("Try To Complaint")}`;
  return <SetupForm qr={await QRCode.toDataURL(link, { margin: 2, width: 220 })} secret={secret.replace(/(.{4})(?=.)/g, "$1 ")} />;
}
