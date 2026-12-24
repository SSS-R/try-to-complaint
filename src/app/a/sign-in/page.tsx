"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Warning } from "@phosphor-icons/react/dist/ssr";

type Errs = { username?: string; password?: string; code?: string };

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="err" role="alert"><Warning size={18} weight="bold" aria-hidden="true" />{msg}</p> : null;
}

export default function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [recovery, setRecovery] = useState(false);
  const [errs, setErrs] = useState<Errs>({});
  const form = useRef<HTMLFormElement>(null);

  const focusFirstInvalid = () => setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);

  function stepOne(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const next: Errs = {};
    if (!String(d.get("username")).trim()) next.username = "Enter your username.";
    if (!String(d.get("password"))) next.password = "Enter your password.";
    setErrs(next);
    if (Object.keys(next).length) return focusFirstInvalid();
    setStep(2);
  }

  function stepTwo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get("code")).trim();
    const bad = recovery ? !v : !/^\d{6}$/.test(v);
    if (bad) {
      setErrs({ code: recovery ? "Enter one of your recovery codes." : "Enter the 6 digits from your authenticator app." });
      return focusFirstInvalid();
    }
    router.push("/a/home");
  }

  return (
    <div className="auth">
      <header className="top">
        <div className="wrap top-in">
          <Link href="/a" className="brand disp wide"><span className="brand-mark">TTC</span> Try To Complaint</Link>
        </div>
      </header>
      <main className="auth-box">
        {step === 1 ? (
          <form ref={form} onSubmit={stepOne} noValidate className="panel">
            <h1 className="disp h2">Sign in</h1>
            <p className="help" style={{ margin: ".5rem 0 1.5rem" }}>Sample sign-in: any username and password work.</p>
            <div className="field">
              <label className="label" htmlFor="username">Username</label>
              <input id="username" name="username" className="input" autoComplete="username" aria-invalid={!!errs.username} aria-describedby={errs.username ? "e-user" : undefined} />
              <FieldError id="e-user" msg={errs.username} />
            </div>
            <div className="field">
              <label className="label" htmlFor="password">Password</label>
              <input id="password" name="password" type="password" className="input" autoComplete="current-password" aria-invalid={!!errs.password} aria-describedby={errs.password ? "e-pass" : undefined} />
              <FieldError id="e-pass" msg={errs.password} />
            </div>
            <button type="submit" className="btn btn--primary btn--block" style={{ marginTop: "1.5rem" }}>Continue</button>
          </form>
        ) : (
          <form ref={form} onSubmit={stepTwo} noValidate className="panel" key={String(recovery)}>
            <h1 className="disp h2">{recovery ? "Recovery code" : "Authenticator code"}</h1>
            <p className="help" style={{ margin: ".5rem 0 1.5rem" }}>
              {recovery ? "Use one of the recovery codes you saved when you registered." : "Open your authenticator app and enter the 6-digit code for Try To Complaint."}
            </p>
            <div className="field">
              <label className="label" htmlFor="code">{recovery ? "Recovery code" : "6-digit code"}</label>
              {recovery ? (
                <input id="code" name="code" className="input mono" autoComplete="off" aria-invalid={!!errs.code} aria-describedby={errs.code ? "e-code" : undefined} />
              ) : (
                <input id="code" name="code" className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-invalid={!!errs.code} aria-describedby={errs.code ? "e-code" : undefined} />
              )}
              <FieldError id="e-code" msg={errs.code} />
            </div>
            <button type="submit" className="btn btn--primary btn--block" style={{ marginTop: "1.5rem" }}>Sign in</button>
            <p style={{ marginTop: ".75rem" }}>
              <button type="button" className="linkbtn" onClick={() => { setRecovery(!recovery); setErrs({}); }}>
                {recovery ? "Use my authenticator app" : "Use a recovery code"}
              </button>
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
