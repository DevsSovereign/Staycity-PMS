import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE } from "@/lib/server/session";

const TIMEOUT_MS = 15_000;
const NO_STORE = { "Cache-Control": "no-store" };

function failure(status: number, code: string) {
  return NextResponse.json(
    { success: false, error: { code, message: "" } },
    { status, headers: NO_STORE },
  );
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/support-chat/attachments/[id]">,
) {
  const { id } = await params;
  const authorization = request.headers.get("authorization");
  const chatBase = process.env.STIL_BASE_URL?.replace(/\/+$/, "");
  if (!request.cookies.get(ACCESS_COOKIE)?.value) {
    return failure(401, "CHAT_401");
  }
  if (!authorization?.startsWith("Bearer ")) return failure(401, "CHAT_401");
  if (!/^[\w-]+$/.test(id)) return failure(404, "CHAT_FILE_404");
  if (!chatBase) return failure(503, "CHAT_NOT_CONFIGURED");

  try {
    const response = await fetch(`${chatBase}/attachments/${id}`, {
      headers: { Authorization: authorization },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const url = response.headers.get("location");
    if (
      response.status >= 300 &&
      response.status < 400 &&
      url?.startsWith("https://")
    ) {
      return NextResponse.json(
        { success: true, data: { url } },
        { headers: NO_STORE },
      );
    }
    return failure(
      response.status >= 400 && response.status < 500 ? response.status : 502,
      `CHAT_FILE_${response.status}`,
    );
  } catch {
    return failure(502, "CHAT_FILE_UNAVAILABLE");
  }
}
