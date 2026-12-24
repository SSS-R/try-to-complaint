"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { CodeInput } from "../client";

export default function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});

  function one(e: React.FormEvent) {
    e.preventDefault();
    const n: Record<string, string> = {};
    if (!user.trim()) n.user = "Enter your username.";
    if (!pass) n.pass = "Enter your password.";
    setErrs(n);
    if (!Object.keys(n).length) setStep(2);
  }
  function two(e: React.FormEvent) {
    e.preventDefault();
    if (recovery ? !code.trim() : code.length !== 6) {
      setErrs({ code: recovery ? "Enter one of your recovery codes." : "Enter the 6-digit code from your authenticator app." });
      return;
    }
    router.push("/c/home");
  }
  const err = (k: string) =>
    errs[k] ? <p id={`${k}-e`} className="error" role="alert"><WarningCircle size={16} weight="bold" aria-hidden /> {errs[k]}</p> : null;

  return (
    <>
      <header className="wrap bar">
        <Link href="/c" className="brand">
          <span className="brand-mark"><ShieldCheck size={16} weight="bold" aria-hidden /></span>
          Try To Complaint
        </Link>
      </header>
      <main className="wrap auth">
        <div className="auth-card">
          <div className="claim">
            <h1 style={{ fontSize: "clamp(1.75rem, 6vw, 2.25rem)" }}>{step === 1 ? "Sign in" : "Enter your code"}</h1>
            <p>{step === 1 ? "Step 1 of 2. Use your username and password." : "Step 2 of 2. Confirm it is you."}</p>
          </div>

          {step === 1 ? (
            <form className="form" onSubmit={one} noValidate>
              <div className="field">
                <label htmlFor="user">Username</label>
                <input id="user" className="input" autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)}
                  aria-invalid={!!errs.user} aria-describedby={errs.user ? "user-e" : undefined} />
                {err("user")}
              </div>
              <div className="field">
                <label htmlFor="pass">Password</label>
                <input id="pass" type="password" className="input" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)}
                  aria-invalid={!!errs.pass} aria-describedby={errs.pass ? "pass-e" : undefined} />
                {err("pass")}
              </div>
              <button className="btn btn-primary btn-block" type="submit">Continue</button>
            </form>
          ) : (
            <form className="form" onSubmit={two} noValidate>
              {recovery ? (
                <div className="field">
                  <label htmlFor="rec">Recovery code</label>
                  <input id="rec" className="input mono" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)}
                    aria-invalid={!!errs.code} aria-describedby={errs.code ? "code-e" : undefined} />
                  {errs.code ? err("code") : <p className="helper">One of the codes you saved when you signed up.</p>}
                </div>
              ) : (
                <CodeInput id="code" value={code} onChange={setCode} error={errs.code} />
              )}
              <button className="btn btn-primary btn-block" type="submit">Verify and sign in</button>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <button type="button" className="link-btn" onClick={() => { setRecovery(!recovery); setCode(""); setErrs({}); }}>
                  {recovery ? "Use authenticator code" : "Use a recovery code"}
                </button>
                <button type="button" className="link-btn" onClick={() => { setStep(1); setCode(""); setErrs({}); }}>
                  <ArrowLeft size={14} aria-hidden /> Back
                </button>
              </div>
            </form>
          )}
        </div>
        <p className="sample" style={{ alignSelf: "end" }}>Sample data. Any input signs you in; nothing is sent.</p>
      </main>
    </>
  );
}
