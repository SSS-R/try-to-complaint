// SAMPLE DATA ONLY. Every complaint, number and ciphertext below is invented for the design
// round. The ciphertexts are random-looking hex, NOT real encryption output.

import type { BoardSlug, Status } from "../domain/boards.ts";
export * from "../domain/boards.ts";

export type Event = { at: string; status: Status; note?: string };
export type Reply = { id: string; official: boolean; body: string; at: string; replies?: Reply[] };

export type StoredRecord = {
  table: string;
  algorithm: string; // which asymmetric scheme sealed the content
  keyVersion: number;
  keyFingerprint: string;
  chunks: string[]; // ciphertext blocks as stored (hex)
  mac: string;
  macValid: boolean; // false = row was edited in the DB, integrity check fails
};

export type Complaint = {
  id: string;
  plate: string; // public reference number; the only identity a complaint has
  board: BoardSlug;
  title: string;
  body: string;
  status: Status;
  meToo: number;
  createdAt: string;
  mine: boolean; // filed by the signed-in sample student
  timeline: Event[];
  replies: Reply[];
  stored: StoredRecord;
};

// Tiny deterministic generator so the fake hex is stable between renders (not crypto).
function fakeHex(seed: number, bytes: number): string {
  let x = seed * 2654435761 >>> 0;
  let out = "";
  for (let i = 0; i < bytes; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    out += (x & 0xff).toString(16).padStart(2, "0");
  }
  return out;
}

function stored(seed: number, chunks: number, macValid = true): StoredRecord {
  return {
    table: "complaints",
    algorithm: "EC-ElGamal · P-256",
    keyVersion: seed % 3 === 0 ? 2 : 3,
    keyFingerprint: fakeHex(seed + 7, 8).match(/.{4}/g)!.join(":"),
    chunks: Array.from({ length: chunks }, (_, i) => fakeHex(seed * 31 + i, 66)),
    mac: fakeHex(seed + 99, 32),
    macValid,
  };
}

// Stand-in for the sealed record of a real complaint until build step 3 encrypts for real.
// #1228 is the sample row whose integrity check fails.
export const sampleRecord = (id: number, body: string) =>
  stored(id, Math.max(1, Math.ceil(new TextEncoder().encode(body).length / 30)), id !== 1228);

export const ME = {
  username: "student_7f2c", // sample
  email: "sample.student@g.bracu.ac.bd", // sample
  department: "CSE",
  joined: "2026-11-02",
  twoFactor: true,
  storedProfile: {
    table: "users",
    algorithm: "RSA-OAEP · 2048",
    keyVersion: 1,
    keyFingerprint: "9c1e:44a0:7b3d:e215",
    chunks: [fakeHex(501, 256), fakeHex(502, 256)],
    mac: fakeHex(503, 32),
    macValid: true,
  } satisfies StoredRecord,
};

export const COMPLAINTS: Complaint[] = [
  {
    id: "c1247",
    plate: "1247",
    board: "facilities",
    title: "Lift queue makes us late for 8:00 classes",
    body:
      "Between 7:45 and 8:05 the lift lobby queue reaches the entrance. Students on upper floors miss the first ten minutes of class, and some faculty mark them late. Could one lift run express to upper floors during that window?",
    status: "submitted",
    meToo: 142,
    createdAt: "2026-12-11T08:12:00",
    mine: true,
    timeline: [{ at: "2026-12-11T08:12:00", status: "submitted" }],
    replies: [
      { id: "r1", official: false, body: "Same at the 11:00 slot too. Stairs are the only option and they are packed.", at: "2026-12-11T09:40:00" },
      {
        id: "r2", official: false, body: "An express lift would help a lot for anyone with a mobility issue.", at: "2026-12-11T10:02:00",
        replies: [{ id: "r2a", official: false, body: "Agreed, that should be the priority case.", at: "2026-12-11T10:30:00" }],
      },
    ],
    stored: stored(1247, 4),
  },
  {
    id: "c1239",
    plate: "1239",
    board: "it-wifi",
    title: "Library Wi-Fi drops every afternoon",
    body:
      "From around 2 pm the reading room network disconnects every few minutes. It is the busiest study time before quizzes. Wired ports near the desks are also dead.",
    status: "review",
    meToo: 86,
    createdAt: "2026-12-09T14:30:00",
    mine: true,
    timeline: [
      { at: "2026-12-09T14:30:00", status: "submitted" },
      { at: "2026-12-10T11:05:00", status: "review", note: "Forwarded to IT. Access points on the reading-room floor are being checked." },
    ],
    replies: [
      { id: "r3", official: true, body: "IT has logged the access-point drops. A firmware update is scheduled this week. We will post here when it is done.", at: "2026-12-10T11:05:00" },
      { id: "r4", official: false, body: "Still dropping today at 3 pm.", at: "2026-12-12T15:10:00" },
    ],
    stored: stored(1239, 3),
  },
  {
    id: "c1231",
    plate: "1231",
    board: "academics",
    title: "Lab PCs missing the compiler we need for the assignment",
    body:
      "Several machines in the programming lab do not have the required compiler installed, so groups share two PCs during lab hours.",
    status: "resolved",
    meToo: 37,
    createdAt: "2026-12-04T10:00:00",
    mine: false,
    timeline: [
      { at: "2026-12-04T10:00:00", status: "submitted" },
      { at: "2026-12-05T09:20:00", status: "review" },
      { at: "2026-12-07T16:45:00", status: "resolved", note: "Compiler installed on all lab machines." },
    ],
    replies: [{ id: "r5", official: true, body: "Installed on every machine in the lab as of Monday. Thank you for reporting it.", at: "2026-12-07T16:45:00" }],
    stored: stored(1231, 2),
  },
  {
    id: "c1228",
    plate: "1228",
    board: "cafeteria",
    title: "Water dispenser on the food court is not being cleaned",
    body: "The drip tray and the tap area have visible residue for over a week. Please set a cleaning schedule and post it next to the dispenser.",
    status: "review",
    meToo: 58,
    createdAt: "2026-12-03T13:15:00",
    mine: false,
    timeline: [
      { at: "2026-12-03T13:15:00", status: "submitted" },
      { at: "2026-12-04T10:00:00", status: "review" },
    ],
    replies: [],
    stored: stored(1228, 2, false), // tampered row: shows the integrity failure state
  },
  {
    id: "c1220",
    plate: "1220",
    board: "safety",
    title: "Poor lighting on the walkway to the gate after evening classes",
    body:
      "After 7 pm the walkway between the building and the main gate is dark and some students have been followed and harassed there. More lighting and a guard at that stretch would make it safer.",
    status: "review",
    meToo: 21,
    createdAt: "2026-12-01T20:05:00",
    mine: false,
    timeline: [
      { at: "2026-12-01T20:05:00", status: "submitted" },
      { at: "2026-12-02T09:00:00", status: "review", note: "Escalated to campus security." },
    ],
    replies: [{ id: "r6", official: true, body: "Campus security has been informed and is reviewing patrol coverage for that walkway.", at: "2026-12-02T09:00:00" }],
    stored: stored(1220, 3),
  },
  {
    id: "c1214",
    plate: "1214",
    board: "transport",
    title: "Evening bus leaves before the last class ends",
    body: "The evening route departs at 6:30 pm but the last class slot ends at 6:50 pm. Students on that route have to leave class early or find their own way home.",
    status: "submitted",
    meToo: 64,
    createdAt: "2026-11-28T18:40:00",
    mine: false,
    timeline: [{ at: "2026-11-28T18:40:00", status: "submitted" }],
    replies: [],
    stored: stored(1214, 2),
  },
  {
    id: "c1203",
    plate: "1203",
    board: "fees-admin",
    title: "No reply on the fee waiver application for three weeks",
    body: "The application was submitted with all documents but there has been no email or portal update.",
    status: "rejected",
    meToo: 9,
    createdAt: "2026-11-20T11:00:00",
    mine: true,
    timeline: [
      { at: "2026-11-20T11:00:00", status: "submitted" },
      { at: "2026-11-22T12:00:00", status: "review" },
      { at: "2026-11-25T15:30:00", status: "rejected", note: "Individual cases are handled by the office directly." },
    ],
    replies: [{ id: "r7", official: true, body: "Individual applications cannot be resolved here. Please contact the office with your application number.", at: "2026-11-25T15:30:00" }],
    stored: stored(1203, 1),
  },
];

export const getComplaint = (id: string) => COMPLAINTS.find((c) => c.id === id);
