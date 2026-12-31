import { currentSession } from "@/auth/current-user";

// The page asks this while someone is typing or reading. Reading the session is what keeps it going.
export async function POST() {
  return new Response(null, { status: (await currentSession())?.stage === "full" ? 204 : 401 });
}
