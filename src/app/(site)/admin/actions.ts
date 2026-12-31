"use server";
// Every action checks the role itself: hiding a button is not access control.
import { refresh } from "next/cache";
import { requireAdmin } from "@/auth/current-user";
import { changeStatus, dismissReports, hide, restore, rotate, setDisabled } from "@/domain/admin";
import { KEY_PURPOSES } from "@/domain/boards";
import { parseId, parseNote, parseStatus } from "@/domain/validate";
import { castVote, suggest } from "@/domain/votes";

const STALE = "That didn't work. Someone else may have changed it already, or the record failed its integrity check. Reload to see the current state.";

// Each returns an error message, or null when it worked.
async function finish(ok: boolean) {
  refresh();
  return ok ? null : STALE;
}

export async function saveStatus(rawId: number, rawFrom: string, rawTo: string, rawNote: string) {
  const admin = await requireAdmin();
  const [id, from, to] = [parseId(rawId), parseStatus(rawFrom), parseStatus(rawTo)];
  const { note, error } = parseNote(rawNote);
  if (error) return error;
  if (!id || !from || !to) return "Choose a status.";
  if (to === "rejected" && !note) return "Say why it is rejected. Students see this note.";
  return finish(await changeStatus(admin, id, from, to, note));
}

const target = (rawId: number, rawReply: number | null) => {
  const complaintId = parseId(rawId);
  const replyId = rawReply === null ? null : parseId(rawReply);
  return complaintId && (rawReply === null || replyId) ? { complaintId, replyId } : null;
};

export async function hideContent(rawId: number, rawReply: number | null, rawNote: string) {
  const admin = await requireAdmin();
  const t = target(rawId, rawReply);
  const { note, error } = parseNote(rawNote);
  if (error) return error;
  if (!note) return "Give a reason.";
  return finish(!!t && (await hide(admin, t, note)));
}

export async function restoreContent(rawId: number, rawReply: number | null) {
  const admin = await requireAdmin();
  const t = target(rawId, rawReply);
  return finish(!!t && (await restore(admin, t)));
}

export async function dismiss(rawId: number, rawReply: number | null) {
  const admin = await requireAdmin();
  const t = target(rawId, rawReply);
  return finish(!!t && (await dismissReports(admin, t)));
}

export async function switchUser(rawId: number, off: boolean) {
  const admin = await requireAdmin();
  const id = parseId(rawId);
  return finish(!!id && (await setDisabled(admin, id, off === true)));
}

// Votes answer with their own message, because there is more than one way for them not to go through.
export async function suggestAdmin(rawId: number, add: boolean) {
  const admin = await requireAdmin();
  const id = parseId(rawId);
  const error = id ? await suggest(admin, id, add === true ? "add" : "remove") : STALE;
  refresh();
  return error;
}
export async function voteOn(rawId: number, yes: boolean) {
  const admin = await requireAdmin();
  const id = parseId(rawId);
  const error = id ? await castVote(admin, id, yes === true) : STALE;
  refresh();
  return error;
}

async function turn(raw: string, fresh: boolean) {
  const admin = await requireAdmin();
  const purpose = KEY_PURPOSES.find((p) => p === raw);
  return finish(!!purpose && (await rotate(admin, purpose, fresh)) !== null);
}
export async function rotateKey(purpose: string) { return turn(purpose, true); }
// Carries on after a rotation that was interrupted.
export async function finishRotation(purpose: string) { return turn(purpose, false); }
