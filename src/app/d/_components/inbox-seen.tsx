"use client";
import { useEffect } from "react";
import { seenInbox } from "../actions";

// Marks the inbox read after it is on screen, so the unread highlight is still there to see this time.
export function InboxSeen() {
  useEffect(() => { seenInbox().catch(() => {}); }, []);
  return null;
}
