"use server";
// Anyone can call these directly, so each one works out who is asking and checks its own input.
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser, requireStudent } from "@/auth/current-user";
import { addReply, createPost, markInboxSeen, report, setMeToo, similarPosts, updatePost, withdrawPost } from "@/domain/complaints";
import { pausedUntil, pauseText } from "@/domain/pause";
import { LIMITS, parseComplaint, parseId, parseNote, parseReason, parseReply, type Errors } from "@/domain/validate";
import { answerOffer } from "@/domain/votes";
import { parseBoard } from "./_components/util";

export type SaveState = { errors: Errors; values: { board: string; title: string; body: string }; failed?: string; done?: { id: number; board: string } };

// rawId null = a new complaint, otherwise an edit.
export async function savePost(rawId: number | null, _prev: SaveState, form: FormData): Promise<SaveState> {
  const me = await currentUser();
  const { errors, values, input } = parseComplaint({ board: form.get("board"), title: form.get("title"), body: form.get("body") });
  if (me.admin) return { errors: {}, values, failed: "Admins answer complaints. Filing one needs a student account." };
  if (!input) return { errors, values };
  if (rawId === null) {
    const until = await pausedUntil(me);
    if (until) return { errors, values, failed: pauseText(until) };
    const done = { id: await createPost(me, input), board: input.board };
    refresh();
    return { errors, values, done };
  }
  const id = parseId(rawId);
  if (!id || !(await updatePost(me, id, input))) {
    return { errors, values, failed: "This complaint can't be edited any more. An admin may have started on it." };
  }
  refresh(); // also drops the old version kept for the Back button
  redirect(`/c/${id}`);
}

// Returns only when it did not work; success leaves the page.
export async function withdraw(rawId: number) {
  const me = await requireStudent();
  const id = parseId(rawId);
  if (!id || !(await withdrawPost(me, id))) return "This complaint can't be withdrawn any more. An admin may have started on it, or hidden one of your replies under it.";
  refresh();
  redirect("/home?mine=1");
}

export async function toggleMeToo(rawId: number, on: boolean) {
  const me = await requireStudent();
  const id = parseId(rawId);
  if (id) await setMeToo(me, id, on === true);
  refresh();
}

// Returns an error message, or null when the reply was posted. `rawSource` = the office an admin answers for; ignored for students.
export async function sendReply(rawId: number, rawParent: number | null, text: string, rawSource: string) {
  const me = await currentUser();
  const { body, error } = parseReply(text);
  if (error) return error;
  const until = await pausedUntil(me);
  if (until) return pauseText(until);
  const id = parseId(rawId);
  const parent = rawParent === null ? null : parseId(rawParent);
  if (!id || (rawParent !== null && !parent) || !(await addReply(me, id, parent, body, parseBoard(rawSource) ?? null))) return "This post or reply is no longer here.";
  refresh();
  return null;
}

// The student's answer when the admins suggest them as an admin.
export async function answerAdminOffer(accept: boolean) {
  const me = await requireStudent();
  const error = await answerOffer(me.id, accept === true);
  refresh();
  return error;
}

export async function seenInbox() {
  await markInboxSeen(await currentUser());
}

// Returns an error message, or null when the report was sent.
export async function sendReport(rawId: number, rawReply: number | null, rawReason: string, rawNote: string) {
  const me = await requireStudent();
  const reason = parseReason(rawReason);
  const { note, error } = parseNote(rawNote);
  if (!reason) return "Choose a reason.";
  if (error) return error;
  const id = parseId(rawId);
  const reply = rawReply === null ? null : parseId(rawReply);
  if (!id || (rawReply !== null && !reply) || !(await report(me, id, reply, reason, note))) return "You can't report this. It may be your own, or already gone.";
  return null;
}

export async function findSimilar(title: string) {
  await requireStudent();
  return typeof title === "string" ? similarPosts(title.slice(0, LIMITS.title)) : [];
}
