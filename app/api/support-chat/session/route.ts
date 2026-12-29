import { NextResponse, type NextRequest } from "next/server";
import { callGateway } from "@/lib/server/gateway";
import { ACCESS_COOKIE } from "@/lib/server/session";

const TIMEOUT_MS = 15_000;
const DEFAULT_LIFETIME_SECONDS = 600;
const NO_STORE = { "Cache-Control": "no-store" };

type Loose = Record<string, unknown>;

function record(value: unknown): Loose {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Loose)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function failure(status: number, code: string, message = "") {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: NO_STORE },
  );
}

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!accessToken) return failure(401, "CHAT_401");

  const chatBase = process.env.STIL_BASE_URL?.replace(/\/+$/, "");
  const secretKey = process.env.STIL_SECRET_KEY;
  if (!chatBase || !secretKey) return failure(503, "CHAT_NOT_CONFIGURED");

  const body = record(await request.json().catch(() => ({})));
  const propertyId = text(body.propertyId);

  let account: Loose;
  try {
    const response = await callGateway({
      path: "staff/auth/me",
      method: "GET",
      accessToken,
    });
    const envelope = record(await response.json().catch(() => ({})));
    if (!response.ok) {
      return failure(
        response.status === 401 || response.status === 403
          ? 401
          : response.status,
        text(record(envelope.error).code) ?? `CHAT_${response.status}`,
        text(record(envelope.error).message),
      );
    }
    account = record(envelope.data);
  } catch {
    return failure(502, "CHAT_ACCOUNT_UNAVAILABLE");
  }

  const staffId = text(account.id);
  if (!staffId) return failure(502, "CHAT_ACCOUNT_UNAVAILABLE");

  const properties = Array.isArray(account.properties)
    ? account.properties.map(record)
    : [];
  const property = propertyId
    ? properties.find((item) => text(item.propertyId) === propertyId)
    : undefined;
  const email = text(account.email);

  try {
    const response = await fetch(`${chatBase}/visitor-sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        visitor_id: `staff_${staffId}`,
        name: text(account.fullName) ?? email ?? "StayCity staff",
        email,
        platform: "web",
        metadata: {
          role: "staff",
          app: "pms",
          ...(property
            ? {
                property_id: text(property.propertyId),
                property_reference: text(property.propertyReference),
                property_name: text(property.propertyName),
                staff_roles: Array.isArray(property.roles)
                  ? property.roles.join(",")
                  : undefined,
              }
            : {}),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const payload = record(await response.json().catch(() => ({})));
    const session = record(payload.data ?? payload);
    const token = text(session.visitor_token);
    if (!response.ok || !token) {
      const error = record(payload.error);
      return failure(
        502,
        text(error.code) ?? "CHAT_UNAVAILABLE",
        text(error.message),
      );
    }
    const expiresIn = Number(session.expires_in);
    return NextResponse.json(
      {
        success: true,
        data: {
          token,
          baseUrl: chatBase,
          expiresIn:
            Number.isFinite(expiresIn) && expiresIn > 0
              ? expiresIn
              : DEFAULT_LIFETIME_SECONDS,
        },
      },
      { headers: NO_STORE },
    );
  } catch {
    return failure(502, "CHAT_UNAVAILABLE");
  }
}
