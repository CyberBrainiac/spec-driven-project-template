import { logger } from "../logger";
import type { ApiError } from "./api-error";

export interface ApiLogContext {
  attempts: number;
  durationMs: number;
}

/** Writes one entry for a failed call (openspec change 261201-1413, AL2–AL6). */
export function logApiError(error: ApiError, context: ApiLogContext): void {
  try {
    const status = error.status === 0 ? "" : `${error.status} `;
    const attempts =
      context.attempts === 1 ? "1 attempt" : `${context.attempts} attempts`;
    const line = `[api] ${error.method} ${error.location} → ${status}${error.code} "${error.message}" (${attempts}, ${context.durationMs} ms)`;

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
      ...(error.cause && { cause: error.cause }),
    };

    if (error.status >= 400 && error.status < 500) logger.warn(line, entry);
    else logger.error(line, entry);
  } catch {
    // The caller must get the ApiError, not an error of the console (AL6).
  }
}
