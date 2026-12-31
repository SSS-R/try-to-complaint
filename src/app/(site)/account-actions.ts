"use server";
// Sign-up, sign-in and account changes. Error messages never say whether a username exists, except when signing up.
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { allow, changePassword, checkCode, checkPassword, clearTries, confirmEmail, correctEmail, createAccount, emailTaken, finishSetup, updateDetails } from "@/auth/accounts";
import { currentSession, currentUser, dropCookie, sessionToken, signIn } from "@/auth/current-user";
import { checkEmailCode, sendEmailCode } from "@/auth/email";
import { endAll, endSession } from "@/auth/sessions";
import { emailProblem, parseDetails, parseEmail, passwordProblem, type DetailErrors } from "@/domain/validate";

const WAIT = "Too many tries. Wait 15 minutes and try again.";
const UNSENT = "We couldn't send a code. Try again in a few minutes.";
const TAKEN = "This email already has an account.";
const EMAIL_CODE = { wait: "Too many tries. Wait an hour and try again.", wrong: "That code didn't work. Codes stop working after 90 seconds. Check the digits, or have it sent again." };
// Where setup starts. The page has to say so when the email could not go out.
const setupAfterSending = async (id: number, email: string) => ((await sendEmailCode(id, email)) ? "/setup" : "/setup?mail=failed");

// The last address is the one our own proxy added; anything before it can be made up by the visitor.
const address = async () => (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
const field = (f: FormData, name: string) => { const v = f.get(name); return typeof v === "string" ? v : ""; };

export type SignUpState = { values: { username: string; email: string; phone: string; department: string }; errors: DetailErrors & { password?: string; again?: string }; failed?: string };

export async function signUp(_prev: SignUpState, f: FormData): Promise<SignUpState> {
  const { values, errors: bad, ok } = parseDetails({ username: f.get("username"), email: f.get("email"), phone: f.get("phone"), department: f.get("department") });
  const errors: SignUpState["errors"] = { ...bad };
  const password = field(f, "password");
  const problem = passwordProblem(password, values.username);
  if (problem) errors.password = problem;
  else if (password !== field(f, "again")) errors.again = "The two passwords are different.";
  if (!ok || errors.password || errors.again) return { values, errors };
  if (!(await allow(`sign-up ${await address()}`, 20, 60))) return { values, errors: {}, failed: "Too many new accounts from this network. Try again in an hour." };
  const made = await createAccount({ ...values, password });
  if ("taken" in made) return { values, errors: made.taken === "username" ? { username: "This username is taken." } : { email: TAKEN } };
  await signIn(made.id, "setup", made.author);
  redirect(await setupAfterSending(made.id, values.email));
}

export type SignInState = { username: string; error?: string };

export async function signInFirst(_prev: SignInState, f: FormData): Promise<SignInState> {
  const username = field(f, "username").trim().slice(0, 40), password = field(f, "password").slice(0, 200);
  if (!username || !password) return { username, error: "Enter your username and password." };
  const from = await address(), who = `password ${username.toLowerCase()}`;
  // Per person and network, per person, and per network (a whole campus can share one address).
  const free = await Promise.all([allow(`${who} ${from}`, 5, 15), allow(who, 30, 15), allow(`network ${from}`, 200, 15)]);
  if (free.includes(false)) return { username, error: WAIT };
  const found = await checkPassword(username, password);
  const wrong = { username, error: "That username and password don't match." };
  if (!found) return wrong;
  await clearTries(`${who} ${from}`);
  const stage = found.user.totpAt ? "code" : "setup";
  if (!(await signIn(found.user.id, stage, found.author, (await currentSession())?.id, found.user.password))) return wrong;
  if (stage === "setup") redirect(found.user.emailAt ? "/setup" : await setupAfterSending(found.user.id, found.user.email));
  redirect("/sign-in");
}

const BAD_CODE = "That code didn't work. Codes change every 30 seconds and work once.";
export async function signInSecond(_prev: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const s = await currentSession();
  if (s?.stage !== "code") redirect("/sign-in");
  const code = field(f, "code").slice(0, 20);
  if (!code.trim()) return { error: "Enter the code first." };
  if (!(await allow(`code ${s.user.id}`, 5, 15))) return { error: WAIT };
  if (!(await checkCode(s.user, code))) return { error: BAD_CODE };
  await clearTries(`code ${s.user.id}`);
  if (!(await signIn(s.user.id, "full", s.author, s.id))) redirect("/sign-in"); // called off, so start again
  refresh();
  redirect("/home");
}

export type EmailState = { error?: string; sent?: boolean; email?: string };

async function unconfirmed() {
  const s = await currentSession();
  if (s?.stage !== "setup") redirect("/sign-in");
  if (s.user.emailAt) redirect("/setup"); // done in another tab
  return s;
}

// Sends another code, to a corrected address if the form has one.
export async function sendCode(_prev: EmailState, f: FormData): Promise<EmailState> {
  const { user } = await unconfirmed();
  const email = f.has("email") ? parseEmail(f.get("email")) : user.email;
  const problem = emailProblem(email) ?? ((await emailTaken(email)) ? TAKEN : undefined);
  if (problem) return { error: problem, email };
  if (email !== user.email && !(await correctEmail(user.id, email))) redirect("/setup");
  refresh();
  return (await sendEmailCode(user.id, email)) ? { sent: true } : { error: UNSENT, email };
}

export async function confirmAddress(_prev: EmailState, f: FormData): Promise<EmailState> {
  const s = await unconfirmed();
  const code = field(f, "code").slice(0, 20);
  if (!code.trim()) return { error: "Enter the code first." };
  const result = await checkEmailCode(s.user.id, s.user.email, code);
  if (result !== "ok") return { error: EMAIL_CODE[result] };
  if (!(await confirmEmail(s.user))) return { error: `${TAKEN} Use another address, or sign in to that account.` };
  if (!(await signIn(s.user.id, "setup", s.author, s.id))) redirect("/sign-in"); // a new ten minutes for the authenticator app
  refresh();
  return {};
}

export type SetupState = { error?: string; codes?: string[] };

export async function confirmApp(_prev: SetupState, f: FormData): Promise<SetupState> {
  const s = await currentSession();
  if (s?.stage !== "setup") redirect("/sign-in");
  if (!s.user.emailAt) redirect("/setup");
  if (!(await allow(`code ${s.user.id}`, 10, 15))) return { error: WAIT };
  const code = field(f, "code").trim();
  if (!/^\d{3}\s?\d{3}$/.test(code)) return { error: "Enter the 6 digits from the app." };
  if (!(await checkCode(s.user, code))) return { error: "That code didn't work. Wait for the next one and try again." };
  const codes = await finishSetup(s.user.id);
  if (!codes) redirect("/sign-in");
  await clearTries(`code ${s.user.id}`);
  await signIn(s.user.id, "full", s.author, s.id);
  return { codes };
}

async function leave(to: string): Promise<never> {
  await endSession(await sessionToken());
  await dropCookie();
  refresh(); // drops pages kept for the Back button
  redirect(to);
}
export async function signOut() { await leave("/sign-in"); }
export async function signOutIdle() { await leave("/sign-in?idle=1"); }
export async function signOutEverywhere(): Promise<null> {
  const me = await currentUser();
  await endAll(me.id);
  await dropCookie();
  refresh();
  redirect("/sign-in");
}

// `sentTo` = the new address a code went to. Nothing is saved until that code comes back.
export type ProfileState = { values: SignUpState["values"]; errors: DetailErrors & { code?: string }; sentTo?: string; saved?: boolean };

export async function saveProfile(prev: ProfileState, f: FormData): Promise<ProfileState> {
  const me = await currentUser();
  const { values, errors, ok } = parseDetails({ username: f.get("username"), email: f.get("email"), phone: f.get("phone"), department: f.get("department") });
  const sentTo = prev.sentTo === values.email ? prev.sentTo : undefined;
  if (!ok) return { values, errors, sentTo };
  const moving = values.email !== (await currentSession())!.user.email;
  if (moving) {
    if (await emailTaken(values.email)) return { values, errors: { email: TAKEN } };
    if (!sentTo || f.has("again")) return (await sendEmailCode(me.id, values.email)) ? { values, errors: {}, sentTo: values.email } : { values, errors: { email: UNSENT }, sentTo };
    const code = field(f, "code").slice(0, 20);
    if (!code.trim()) return { values, errors: { code: "Enter the code first." }, sentTo };
    const result = await checkEmailCode(me.id, values.email, code);
    if (result !== "ok") return { values, errors: { code: EMAIL_CODE[result] }, sentTo };
  }
  const taken = await updateDetails(me.id, values, moving);
  if (taken) return { values, errors: taken === "username" ? { username: "This username is taken." } : { email: TAKEN }, sentTo };
  refresh();
  return { values, errors: {}, saved: true };
}

export type PasswordState = { errors: { current?: string; password?: string; again?: string; app?: string }; saved?: boolean };

export async function savePassword(_prev: PasswordState, f: FormData): Promise<PasswordState> {
  const me = await currentUser(), s = (await currentSession())!;
  const next = field(f, "password"), problem = passwordProblem(next, s.user.username);
  if (problem) return { errors: { password: problem } };
  if (next !== field(f, "again")) return { errors: { again: "The two passwords are different." } };
  const code = field(f, "app").slice(0, 20);
  if (!code.trim()) return { errors: { app: "Enter the code first." } };
  if (!(await allow(`change ${me.id}`, 5, 15))) return { errors: { current: WAIT } };
  const wrong = await changePassword(s.user, field(f, "current").slice(0, 200), code, next, me.sessionId);
  if (wrong) return { errors: wrong === "code" ? { app: BAD_CODE } : { current: "This is not your current password." } };
  await clearTries(`change ${me.id}`);
  refresh();
  return { errors: {}, saved: true };
}
