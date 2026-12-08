import { markErrorReported } from "../errors/report-error";
import { logger } from "../logger";
import type { ApiError } from "./api-error";

export interface ApiLogContext {
  attempts: number;
  durationMs: number;
}

export interface ApiRetryContext {
  /** The number of this retry: 1, 2, 3. */
  retry: number;
  max: number;
  delayMs: number;
}

/** `[api] GET /vacancies → 503 SERVICE_UNAVAILABLE`. With the status 0, no status. */
function summary(error: ApiError): string {
  const status = error.status === 0 ? "" : `${error.status} `;
  return `[api] ${error.method} ${error.location} → ${status}${error.code}`;
}

/** Writes one entry for a failed call (openspec change 261201-1413, AL2–AL6). */
export function logApiError(error: ApiError, context: ApiLogContext): void {
  try {
    const attempts =
      context.attempts === 1 ? "1 attempt" : `${context.attempts} attempts`;
    const line = `${summary(error)} "${error.message}" (${attempts}, ${context.durationMs} ms)`;

    // A plain object: the console shows an Error only as a stack (AL4).
    // No query string, headers or request body (AL5).
    const entry = {
      code: error.code,
      status: error.status,
      message: error.message,
      ...(error.details && { details: error.details }),
      method: error.method,
      location: error.location,
      attempts: context.attempts,
      durationMs: context.durationMs,
      timestamp: error.timestamp,
      // The back log line has the same ID (openspec change 261208-1521, RQ6).
      ...(error.requestId && { requestId: error.requestId }),
      ...(error.cause && { cause: error.cause }),
    };

    if (error.status >= 400 && error.status < 500) logger.warn(line, entry);
    else logger.error(line, entry);

    // React Query and error.tsx write no second entry (openspec change 261203-1041, ER5).
    markErrorReported(error);
  } catch {
    // The caller must get the ApiError, not an error of the console (AL6).
  }
}

/** Writes a debug line before a retry, in development only (openspec change 261201-1414, AR8). */
export function logApiRetry(error: ApiError, context: ApiRetryContext): void {
  try {
    logger.debug(
      `${summary(error)}, retry ${context.retry} of ${context.max} in ${Math.round(context.delayMs)} ms`,
    );
  } catch {
    // A log never changes the result of the call.
  }
}
