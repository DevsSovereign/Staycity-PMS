export type ApiErrorDetail = { path: string; message: string };

export type ApiErrorBody = {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly correlationId: string | null;

  constructor(
    status: number,
    body: ApiErrorBody,
    correlationId: string | null,
  ) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.details = body.details ?? [];
    this.correlationId = correlationId;
  }

  fieldMessage(path: string) {
    return this.details.find((detail) => detail.path === path)?.message;
  }

  get isConflict() {
    return this.status === 409;
  }

  get isUnavailable() {
    return this.status === 502 || this.status === 503;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function errorMessage(error: unknown) {
  return isApiError(error) && error.message ? error.message : null;
}

export function fieldError(error: unknown, path: string) {
  return isApiError(error) ? error.fieldMessage(path) : undefined;
}
