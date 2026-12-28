import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE } from "@/lib/server/session";

type UploadedFile = {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

function failure(status: number, message: string, correlationId: string) {
  return NextResponse.json(
    {
      success: false,
      error: { code: `UPLOAD_${status}`, message },
      correlationId,
    },
    { status },
  );
}

async function upstreamMessage(response: Response) {
  const body = await response.json().catch(() => null);
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    const error = record.error as Record<string, unknown> | undefined;
    if (typeof error?.message === "string") return error.message;
    if (typeof record.message === "string") return record.message;
  }
  return "";
}

function fileName(url: string, fallback: string) {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "");
  } catch {
    return fallback;
  }
}

function isGateway(uploadUrl: URL) {
  const gateway = process.env.STAYCITY_API_URL;
  return (
    Boolean(gateway) && new URL(gateway as string).origin === uploadUrl.origin
  );
}

async function uploadToGateway(
  request: NextRequest,
  uploadUrl: URL,
  files: File[],
  correlationId: string,
) {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const headers = new Headers({ "x-correlation-id": correlationId });
  const propertyId = request.headers.get("x-property-id");
  if (propertyId) headers.set("x-property-id", propertyId);
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);

  const upstream = await fetch(uploadUrl, {
    method: "POST",
    headers,
    body: form,
    cache: "no-store",
  });
  if (!upstream.ok) {
    return failure(
      upstream.status,
      await upstreamMessage(upstream),
      correlationId,
    );
  }
  const body = await upstream.json();
  return NextResponse.json({ success: true, data: body.data ?? body });
}

async function uploadToService(
  uploadUrl: URL,
  files: File[],
  correlationId: string,
) {
  const uploaded: UploadedFile[] = [];
  for (const file of files) {
    const form = new FormData();
    form.append("file", file);
    const upstream = await fetch(uploadUrl, {
      method: "POST",
      body: form,
      cache: "no-store",
    });
    if (!upstream.ok) {
      return failure(
        upstream.status,
        await upstreamMessage(upstream),
        correlationId,
      );
    }
    const body = (await upstream.json().catch(() => null)) as {
      url?: unknown;
      message?: unknown;
    } | null;
    if (typeof body?.url !== "string") {
      return failure(
        502,
        typeof body?.message === "string" ? body.message : "",
        correlationId,
      );
    }
    uploaded.push({
      url: body.url,
      filename: fileName(body.url, file.name),
      originalName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
  }
  return NextResponse.json({ success: true, data: { files: uploaded } });
}

export async function POST(request: NextRequest) {
  const correlationId =
    request.headers.get("x-correlation-id") ?? crypto.randomUUID();
  if (!request.cookies.get(ACCESS_COOKIE)?.value) {
    return failure(401, "", correlationId);
  }
  const configured = process.env.UPLOAD_URL;
  if (!configured) throw new Error("UPLOAD_URL is not configured.");
  const uploadUrl = new URL(configured);

  const incoming = await request.formData();
  const files = incoming
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  try {
    return isGateway(uploadUrl)
      ? await uploadToGateway(request, uploadUrl, files, correlationId)
      : await uploadToService(uploadUrl, files, correlationId);
  } catch {
    return failure(502, "", correlationId);
  }
}
