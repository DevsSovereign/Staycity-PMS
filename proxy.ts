import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE } from "@/lib/server/session";

export function proxy(request: NextRequest) {
  if (request.cookies.has(REFRESH_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/properties", "/properties/:path*"],
};
