"use server";
// Sign-up, sign-in and account changes. Error messages never say whether a username exists, except when signing up.
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { allow, changePassword, checkCode, checkPassword, clearTries, createAccount, finishSetup, updateDetails } from "@/auth/accounts";
import { currentSession, currentUser, dropCookie, sessionToken, signIn } from "@/auth/current-user";
import { endAll, endSession } from "@/auth/sessions";
import { parseDetails, passwordProblem, type DetailErrors } from "@/domain/validate";

const WAIT = "Too many tries. Wait 15 minutes and try again.";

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
  if ("taken" in made) return { values, errors: made.taken === "username" ? { username: "This username is taken." } : { email: "This email already has an account." } };
  await signIn(made.id, "setup", made.author);
  redirect("/d/setup");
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
  if (stage === "setup") redirect("/d/setup");
  redirect("/d/sign-in");
}

export async function signInSecond(_prev: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const s = await currentSession();
  if (s?.stage !== "code") redirect("/d/sign-in");
  const code = field(f, "code").slice(0, 20);
  if (!code.trim()) return { error: "Enter the code first." };
  if (!(await allow(`code ${s.user.id}`, 5, 15))) return { error: WAIT };
  if (!(await checkCode(s.user, code))) return { error: "That code didn't work. Codes change every 30 seconds and work once." };
  await clearTries(`code ${s.user.id}`);
  if (!(await signIn(s.user.id, "full", s.author, s.id))) redirect("/d/sign-in"); // called off, so start again
  refresh();
  redirect("/d/home");
}

export type SetupState = { error?: string; codes?: string[] };

export async function confirmApp(_prev: SetupState, f: FormData): Promise<SetupState> {
  const s = await currentSession();
  if (s?.stage !== "setup") redirect("/d/sign-in");
  if (!(await allow(`code ${s.user.id}`, 10, 15))) return { error: WAIT };
  const code = field(f, "code").trim();
  if (!/^\d{3}\s?\d{3}$/.test(code)) return { error: "Enter the 6 digits from the app." };
  if (!(await checkCode(s.user, code))) return { error: "That code didn't work. Wait for the next one and try again." };
  const codes = await finishSetup(s.user.id);
  if (!codes) redirect("/d/sign-in");
  await clearTries(`code ${s.user.id}`);
  await signIn(s.user.id, "full", s.author, s.id);
  return { codes };
}

export async function signOut() {
  await endSession(await sessionToken());
  await dropCookie();
  refresh(); // drops pages kept for the Back button
  redirect("/d/sign-in");
}
export async function signOutEverywhere(): Promise<null> {
  const me = await currentUser();
  await endAll(me.id);
  await dropCookie();
  refresh();
  redirect("/d/sign-in");
}

export type ProfileState = { values: SignUpState["values"]; errors: DetailErrors; saved?: boolean };

export async function saveProfile(_prev: ProfileState, f: FormData): Promise<ProfileState> {
  const me = await currentUser();
  const { values, errors, ok } = parseDetails({ username: f.get("username"), email: f.get("email"), phone: f.get("phone"), department: f.get("department") });
  if (!ok) return { values, errors };
  const taken = await updateDetails(me.id, values);
  if (taken) return { values, errors: taken === "username" ? { username: "This username is taken." } : { email: "This email already has an account." } };
  refresh();
  return { values, errors: {}, saved: true };
}

export type PasswordState = { errors: { current?: string; password?: string; again?: string }; saved?: boolean };

export async function savePassword(_prev: PasswordState, f: FormData): Promise<PasswordState> {
  const me = await currentUser(), s = (await currentSession())!;
  const next = field(f, "password"), problem = passwordProblem(next, s.user.username);
  if (problem) return { errors: { password: problem } };
  if (next !== field(f, "again")) return { errors: { again: "The two passwords are different." } };
  if (!(await allow(`change ${me.id}`, 5, 15))) return { errors: { current: WAIT } };
  if (!(await changePassword(s.user, field(f, "current").slice(0, 200), next, me.sessionId))) return { errors: { current: "This is not your current password." } };
  await clearTries(`change ${me.id}`);
  refresh();
  return { errors: {}, saved: true };
}
