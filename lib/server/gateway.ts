import { NextResponse } from "next/server";

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "content-type",
  "x-property-id",
  "x-correlation-id",
];

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "x-correlation-id",
];

export type GatewayCall = {
  path: string;
  method: string;
  search?: string;
  headers?: Headers;
  body?: BodyInit | null;
  accessToken?: string;
};

function gatewayUrl(path: string, search = "") {
  const base = process.env.STAYCITY_API_URL;
  if (!base) throw new Error("STAYCITY_API_URL is not configured.");
  return `${base.replace(/\/+$/, "")}/api/v1/${path}${search}`;
}

export async function callGateway({
  path,
  method,
  search,
  headers,
  body,
  accessToken,
}: GatewayCall) {
  const outgoing = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = headers?.get(name);
    if (value) outgoing.set(name, value);
  }
  if (!outgoing.has("x-correlation-id")) {
    outgoing.set("x-correlation-id", crypto.randomUUID());
  }
  if (accessToken) outgoing.set("authorization", `Bearer ${accessToken}`);

  return fetch(gatewayUrl(path, search), {
    method,
    headers: outgoing,
    body: method === "GET" || method === "HEAD" ? undefined : body,
    redirect: "error",
    cache: "no-store",
  });
}

export function relay(upstream: Response) {
  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(upstream.body, { status: upstream.status, headers });
}

export function unreachable(correlationId: string) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "GATEWAY_502",
        message:
          "StayCity is not responding right now. Nothing was changed. Try again in a moment.",
      },
      correlationId,
    },
    { status: 502 },
  );
}
