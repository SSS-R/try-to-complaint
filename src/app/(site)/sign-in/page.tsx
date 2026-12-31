import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { currentSession } from "@/auth/current-user";
import { Loading, PlainPage } from "../_components/plain-page";
import { CodeForm, PasswordForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in: Try To Complaint" };

export default function SignIn({ searchParams }: PageProps<"/sign-in">) {
  return <PlainPage><Suspense fallback={<Loading />}><Step idle={searchParams.then((q) => q.idle === "1")} /></Suspense></PlainPage>;
}

async function Step({ idle }: { idle: Promise<boolean> }) {
  const s = await currentSession();
  if (s?.stage === "full") redirect("/home");
  if (s?.stage === "setup") redirect("/setup");
  return <ViewTransition key={s ? "code" : "password"} enter="step" exit="step" default="none">{s ? <CodeForm key={s.id} /> : <PasswordForm idle={await idle} />}</ViewTransition>;
}
