import {
  CODE_BY_STATUS,
  ERROR_TABLE,
  HTTP_STATUS_MESSAGES,
  isErrorCode,
  parseRetryAfter,
  type AppError,
  type ErrorCause,
  type ErrorCode,
  type ErrorDetails,
  type ErrorResponse,
} from "@repo/shared";
import type { HttpMethod } from "./client";

/** The request that failed. */
export interface FailedRequest {
  method: HttpMethod;
  /** The request path with no query string. */
  location: string;
}

interface ApiErrorFields extends FailedRequest {
  code: ErrorCode;
  status: number;
  message: string;
  details?: ErrorDetails;
  timestamp: string;
  cause?: ErrorCause;
  retryAfterMs?: number;
  requestId?: string;
}

/** The error of each failed call of the API layer (openspec change 261201-1412, AC5). */
export class ApiError extends Error implements AppError {
  override readonly name = "ApiError";
  readonly code: ErrorCode;
  /** The HTTP status of the response, or 0 when no response came. */
  readonly status: number;
  declare readonly details?: ErrorDetails;
  readonly retryable: boolean;
  readonly source = "http";
  readonly type = "ApiError";
  readonly timestamp: string;
  /** The request path with no query string. */
  readonly location: string;
  readonly method: HttpMethod;
  declare readonly cause?: ErrorCause;
  /** The wait of a valid `Retry-After` of the response, in ms (openspec change 261201-1414, AR9). */
  declare readonly retryAfterMs?: number;
  /** `metadata.requestId` of the error response (openspec change 261208-1521, RQ6). */
  declare readonly requestId?: string;

  constructor(fields: ApiErrorFields) {
    super(fields.message, fields.cause ? { cause: fields.cause } : undefined);
    this.code = fields.code;
    this.status = fields.status;
    this.retryable = ERROR_TABLE[fields.code].retryable;
    this.timestamp = fields.timestamp;
    this.location = fields.location;
    this.method = fields.method;
    // `declare` adds no key, so an error with no details has no `details` key.
    if (fields.details) this.details = fields.details;
    if (fields.retryAfterMs !== undefined)
      this.retryAfterMs = fields.retryAfterMs;
    if (fields.requestId) this.requestId = fields.requestId;
  }
}

/** The code of a status with no error code (AC6, steps 2 and 3). */
function codeOfStatus(status: number): ErrorCode {
  return (
    CODE_BY_STATUS[status] ??
    (status >= 400 && status < 500 ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR")
  );
}

function isErrorResponse(body: unknown): body is Partial<ErrorResponse> {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { success?: unknown }).success === false
  );
}

/** Turns a response that is not a success into an `ApiError` (AC6–AC8). */
export function apiErrorFromResponse(
  response: Response,
  body: unknown,
  request: FailedRequest,
): ApiError {
  const { status } = response;
  const retryAfterMs = parseRetryAfter(
    response.headers.get("Retry-After"),
    Date.now(),
  );
  if (!isErrorResponse(body)) {
    // Not an API response: a wrong URL or the page of a proxy (AC8).
    const code = codeOfStatus(status);
    return new ApiError({
      ...request,
      code,
      status,
      message: HTTP_STATUS_MESSAGES[status] ?? ERROR_TABLE[code].message,
      timestamp: new Date().toISOString(),
      retryAfterMs,
    });
  }

  const metadata = body.metadata;
  const code = isErrorCode(metadata?.errorCode)
    ? metadata.errorCode
    : codeOfStatus(status);
  const message = body.message ?? ERROR_TABLE[code].message;
  const debug = metadata?.debug;
  return new ApiError({
    ...request,
    code,
    status,
    message,
    details: body.details,
    timestamp: metadata?.timestamp ?? new Date().toISOString(),
    retryAfterMs,
    requestId: metadata?.requestId,
    cause: debug && {
      type: debug.exceptionType,
      message,
      stack: debug.stackTrace,
      cause: debug.cause,
    },
  });
}

/** Turns an error of `fetch` into an `ApiError`: no response came (AC9). */
export function apiErrorFromFetchError(
  error: unknown,
  timedOut: boolean,
  request: FailedRequest,
): ApiError {
  const code = timedOut ? "TIMEOUT" : "NETWORK_ERROR";
  return new ApiError({
    ...request,
    code,
    status: 0,
    message: ERROR_TABLE[code].message,
    timestamp: new Date().toISOString(),
    cause:
      error instanceof Error
        ? { type: error.name, message: error.message }
        : { type: "UnknownError", message: String(error) },
  });
}
