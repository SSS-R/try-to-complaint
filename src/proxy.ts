import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "./auth/cookie";

// Saves signed-out visitors a flash of an empty page. This is not the access check: every page and action does its own.
export function proxy(request: NextRequest) {
  if (!request.cookies.has(COOKIE)) return NextResponse.redirect(new URL("/d/sign-in", request.url));
}

export const config = { matcher: ["/d/home", "/d/new", "/d/inbox", "/d/profile", "/d/c/:path*", "/d/admin/:path*"] };
