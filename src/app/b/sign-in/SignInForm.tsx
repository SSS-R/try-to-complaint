"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "../_components/Field";

type Errors = Record<string, string>;

export default function SignInForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [recovery, setRecovery] = useState(false);
  const [err, setErr] = useState<Errors>({});

  function first(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const x: Errors = {};
    if (!String(f.get("username") ?? "").trim()) x.username = "Enter your username.";
    if (!String(f.get("password") ?? "")) x.password = "Enter your password.";
    setErr(x);
    if (!Object.keys(x).length) setStep(2);
  }

  function second(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    if (!code) {
      setErr({ code: recovery ? "Enter a recovery code." : "Enter the 6-digit code from your app." });
      return;
    }
    router.push("/b/home");
  }

  return (
    <>
      <p className="sc legend" aria-label={`Step ${step} of 2`}>
        <span className={`status ${step === 1 ? "on" : ""}`}><span className="key">A</span>Password</span>
        <span className={`status ${step === 2 ? "on" : ""}`}><span className="key">B</span>Code</span>
      </p>
      <h1>Sign in</h1>
      {step === 1 ? (
        <form onSubmit={first} noValidate>
          <Field id="username" label="Username" error={err.username}>
            <input id="username" name="username" className="ctl" autoComplete="username" aria-invalid={!!err.username} aria-describedby="username-e" />
          </Field>
          <Field id="password" label="Password" error={err.password}>
            <input id="password" name="password" type="password" className="ctl" autoComplete="current-password" aria-invalid={!!err.password} aria-describedby="password-e" />
          </Field>
          <div className="actions" style={{ marginTop: "2rem" }}>
            <button type="submit" className="btn btn-primary">Continue</button>
          </div>
        </form>
      ) : (
        <form onSubmit={second} noValidate>
          <Field
            id="code"
            label={recovery ? "Recovery code" : "Authenticator code"}
            hint={recovery ? "Use one of the recovery codes you saved. Each works once." : "Open your authenticator app and enter the 6-digit code."}
            error={err.code}
          >
            {recovery ? (
              <input id="code" name="code" className="ctl" autoComplete="off" autoFocus aria-invalid={!!err.code} aria-describedby="code-h code-e" />
            ) : (
              <input id="code" name="code" className="ctl" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus aria-invalid={!!err.code} aria-describedby="code-h code-e" />
            )}
          </Field>
          <div className="actions" style={{ marginTop: "2rem" }}>
            <button type="submit" className="btn btn-primary">Sign in</button>
            <button type="button" className="linkbtn" onClick={() => { setRecovery(!recovery); setErr({}); }}>
              {recovery ? "Use the authenticator code" : "Use a recovery code"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
