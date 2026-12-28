import { NextResponse, type NextRequest } from "next/server";
import { callGateway, relay, unreachable } from "@/lib/server/gateway";
import {
  KEEP_COOKIE,
  REFRESH_COOKIE,
  clearSession,
  writeSession,
} from "@/lib/server/session";

export async function POST(request: NextRequest) {
  const correlationId = crypto.randomUUID();
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value ?? "";

  let upstream: Response;
  try {
    upstream = await callGateway({
      path: "staff/auth/refresh",
      method: "POST",
      headers: new Headers({
        "content-type": "application/json",
        "x-correlation-id": correlationId,
      }),
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    return unreachable(correlationId);
  }

  if (!upstream.ok) {
    const response = relay(upstream);
    if (upstream.status < 500) clearSession(response);
    return response;
  }

  const envelope = await upstream.json();
  const response = NextResponse.json({
    success: true,
    data: { refreshed: true },
  });
  writeSession(
    response,
    envelope.data,
    request.cookies.get(KEEP_COOKIE)?.value === "1",
  );
  return response;
}
