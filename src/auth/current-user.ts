import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { authorKey, type Reader } from "./author";
import { COOKIE, LIVE } from "./cookie";
import { LONGEST, readSession, startSession, type Stage } from "./sessions";

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value ?? "";
export const currentSession = cache(async () => {
  const token = await sessionToken();
  await io(); // whether a session is still valid depends on the clock, so never decide it ahead of the request
  return readSession(token);
});

export async function signIn(userId: number, stage: Stage, author: Uint8Array, replaces?: number) {
  const token = await startSession(userId, stage, author, replaces);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: LIVE, sameSite: "lax", path: "/", maxAge: LONGEST / 1000 });
}
export const dropCookie = async () => { (await cookies()).delete({ name: COOKIE, path: "/", secure: LIVE }); };

export type Viewer = Reader & { sessionId: number };

// Whoever is signed in. Everyone else is sent to the sign-in page, whatever page or action asked.
export const currentUser = cache(async (): Promise<Viewer> => {
  const s = await currentSession();
  if (s?.stage !== "full") redirect("/d/sign-in");
  return { id: s.user.id, admin: s.user.role === "admin", author: authorKey(s.author), sessionId: s.id };
});

// Everyone else gets a plain "not found", so the admin pages don't announce themselves.
export async function requireAdmin() {
  const me = await currentUser();
  if (!me.admin) notFound();
  return me.id;
}

// Admins answer and moderate. Filing, editing, Me too and reporting belong to students.
export async function requireStudent() {
  const me = await currentUser();
  if (me.admin) notFound();
  return me;
}
