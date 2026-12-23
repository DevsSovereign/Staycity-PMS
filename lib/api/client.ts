import { ApiError } from "./errors";

type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  form?: FormData;
  query?: Record<string, QueryValue | QueryValue[]>;
  propertyId?: string;
  signal?: AbortSignal;
};

const PUBLIC_PATHS = new Set([
  "staff/auth/forgot-password",
  "staff/auth/verify-code",
  "staff/auth/reset-password",
]);

let refreshing: Promise<boolean> | null = null;

function refreshSession() {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

let onSessionEnd: () => void = () => undefined;

export function setSessionEndHandler(handler: () => void) {
  onSessionEnd = handler;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    const values = Array.isArray(value) ? value : [value];
    const kept = values.filter(
      (item) => item !== undefined && item !== null && item !== "",
    );
    if (kept.length > 0) params.set(key, kept.join(","));
  }
  const search = params.toString();
  const base = path.startsWith("/") ? path : `/api/gateway/${path}`;
  return `${base}${search ? `?${search}` : ""}`;
}

async function send(path: string, options: RequestOptions) {
  const headers = new Headers({ accept: "application/json" });
  if (options.body !== undefined)
    headers.set("content-type", "application/json");
  if (options.propertyId) headers.set("x-property-id", options.propertyId);
  const body =
    options.form ??
    (options.body === undefined ? undefined : JSON.stringify(options.body));

  const run = () =>
    fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body,
      signal: options.signal,
      credentials: "same-origin",
    });

  const response = await run();
  if (response.status !== 401 || PUBLIC_PATHS.has(path)) return response;

  if (await refreshSession()) {
    const retried = await run();
    if (retried.status !== 401) return retried;
  }
  onSessionEnd();
  return response;
}

async function toError(response: Response) {
  const envelope = await response.json().catch(() => null);
  return new ApiError(
    response.status,
    envelope?.error ?? { code: `HTTP_${response.status}`, message: "" },
    envelope?.correlationId ?? response.headers.get("x-correlation-id"),
  );
}

export async function request<T>(path: string, options: RequestOptions = {}) {
  const response = await send(path, options);
  if (!response.ok) throw await toError(response);
  const envelope = await response.json();
  if (envelope?.success === false) {
    throw new ApiError(response.status, envelope.error, envelope.correlationId);
  }
  return envelope.data as T;
}

export async function requestForm<T>(path: string, options: RequestOptions) {
  const response = await send(path, { ...options, method: "POST" });
  if (!response.ok) throw await toError(response);
  const envelope = await response.json();
  if (envelope?.success === false) {
    throw new ApiError(response.status, envelope.error, envelope.correlationId);
  }
  return (envelope && "data" in envelope ? envelope.data : envelope) as T;
}

export async function requestRoute<T>(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  if (!response.ok) throw await toError(response);
  const envelope = await response.json();
  return envelope.data as T;
}

export async function download(path: string, options: RequestOptions = {}) {
  const response = await send(path, options);
  if (!response.ok) throw await toError(response);
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const blob = await response.blob();
  return { blob, filename: match ? decodeURIComponent(match[1]) : null };
}

export function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function createOperationReference(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}
