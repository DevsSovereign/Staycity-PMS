import { NextResponse, type NextRequest } from "next/server";
import { callGateway, relay, unreachable } from "@/lib/server/gateway";
import { writeAccount, writeSession } from "@/lib/server/session";

export async function POST(request: NextRequest) {
  const correlationId =
    request.headers.get("x-correlation-id") ?? crypto.randomUUID();
  const payload = await request.json();
  const keepSignedIn = payload.keepSignedIn === true;

  let upstream: Response;
  try {
    upstream = await callGateway({
      path: "staff/auth/login",
      method: "POST",
      headers: new Headers({
        "content-type": "application/json",
        "x-correlation-id": correlationId,
      }),
      body: JSON.stringify(payload),
    });
  } catch {
    return unreachable(correlationId);
  }

  if (!upstream.ok) return relay(upstream);

  const { data } = await upstream.json();
  const account = {
    id: data.id,
    email: data.email,
    identityType: data.identityType,
    properties: data.properties,
  };
  const response = NextResponse.json({ success: true, data: account });
  writeSession(response, data, keepSignedIn);
  writeAccount(response, account, data, keepSignedIn);
  return response;
}
