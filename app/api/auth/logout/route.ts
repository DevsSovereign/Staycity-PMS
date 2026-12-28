import { NextResponse, type NextRequest } from "next/server";
import { callGateway } from "@/lib/server/gateway";
import { ACCESS_COOKIE, clearSession } from "@/lib/server/session";

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

  if (accessToken) {
    await callGateway({
      path: "staff/auth/logout",
      method: "POST",
      accessToken,
    }).catch(() => undefined);
  }

  const response = NextResponse.json({ success: true, data: null });
  clearSession(response);
  return response;
}
