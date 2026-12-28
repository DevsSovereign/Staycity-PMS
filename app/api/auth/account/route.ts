import { NextResponse, type NextRequest } from "next/server";
import { callGateway, relay, unreachable } from "@/lib/server/gateway";
import {
  ACCESS_COOKIE,
  ACCOUNT_COOKIE,
  readAccount,
} from "@/lib/server/session";

export async function GET(request: NextRequest) {
  const correlationId = crypto.randomUUID();
  const stored = readAccount(request.cookies.get(ACCOUNT_COOKIE)?.value);

  let upstream: Response;
  try {
    upstream = await callGateway({
      path: "staff/auth/me",
      method: "GET",
      headers: new Headers({ "x-correlation-id": correlationId }),
      accessToken: request.cookies.get(ACCESS_COOKIE)?.value,
    });
  } catch {
    return stored
      ? NextResponse.json({ success: true, data: stored })
      : unreachable(correlationId);
  }

  if (upstream.ok || upstream.status === 401 || !stored) return relay(upstream);
  return NextResponse.json({ success: true, data: stored });
}
