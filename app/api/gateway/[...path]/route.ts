import { NextResponse, type NextRequest } from "next/server";
import { callGateway, relay, unreachable } from "@/lib/server/gateway";
import { ACCESS_COOKIE, clearSession } from "@/lib/server/session";

const ALLOWED_ROOTS = ["staff/auth", "hms", "finance", "reports"];
const SESSION_ROUTES = new Set(["staff/auth/login", "staff/auth/refresh"]);
const REVOKING_ROUTES = new Set(["staff/auth/change-password"]);

type Context = RouteContext<"/api/gateway/[...path]">;

function isAllowed(segments: string[], path: string) {
  if (segments.some((segment) => segment === "." || segment === "..")) {
    return false;
  }
  if (SESSION_ROUTES.has(path)) return false;
  return ALLOWED_ROOTS.some(
    (root) => path === root || path.startsWith(`${root}/`),
  );
}

async function forward(request: NextRequest, context: Context) {
  const { path: segments } = await context.params;
  const path = segments.map(encodeURIComponent).join("/");

  if (!isAllowed(segments, path)) {
    return new NextResponse(null, { status: 404 });
  }

  const correlationId =
    request.headers.get("x-correlation-id") ?? crypto.randomUUID();
  const headers = new Headers(request.headers);
  headers.set("x-correlation-id", correlationId);

  let upstream: Response;
  try {
    upstream = await callGateway({
      path,
      method: request.method,
      search: request.nextUrl.search,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? null
          : await request.arrayBuffer(),
      accessToken: request.cookies.get(ACCESS_COOKIE)?.value,
    });
  } catch {
    return unreachable(correlationId);
  }

  const response = relay(upstream);
  if (REVOKING_ROUTES.has(path) && upstream.ok) clearSession(response);
  return response;
}

export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};
