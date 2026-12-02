import type { ApiError } from "./api-error";
import type { HttpMethod } from "./client";

// When and how long the API layer waits before it sends a request again
// (openspec change 261201-1414, AR1–AR7).

export const DEFAULT_RETRIES = 3;
export const SERVER_MAX_RETRY_AFTER_MS = 10_000;

/** The maximum count of retries of a call (AR2, AR3). */
export function maxRetries(
  method: HttpMethod,
  retry: boolean | number | undefined,
): number {
  if (retry === false) return 0;
  if (retry === true) return DEFAULT_RETRIES;
  if (typeof retry === "number") {
    // A count that is not a whole number of 0 or more gives no retry.
    return Number.isInteger(retry) && retry >= 0 ? retry : 0;
  }
  // A repeated POST or PATCH can make a duplicate.
  return method === "POST" || method === "PATCH" ? 0 : DEFAULT_RETRIES;
}

/** True when the error is retryable and the wait is allowed on this side (AR1, AR6). */
export function shouldRetry(error: ApiError): boolean {
  if (!error.retryable) return false;
  // A Server Component cannot render the page during a long wait.
  const onServer = typeof window === "undefined";
  return !(onServer && (error.retryAfterMs ?? 0) > SERVER_MAX_RETRY_AFTER_MS);
}

/** The wait before retry n, in ms: `Retry-After`, else about 1 s, 2 s, 4 s (AR4, AR5). */
export function retryDelay(retryNumber: number, error: ApiError): number {
  return (
    error.retryAfterMs ??
    1000 * 2 ** (retryNumber - 1) * (1 + 0.25 * Math.random())
  );
}

/** Seconds or an HTTP date to ms. `undefined` for a value that is not valid (AR5). */
export function parseRetryAfter(
  value: string | null,
  now: number,
): number | undefined {
  if (value === null) return undefined;
  const text = value.trim();
  // Check the seconds first: Date.parse('30') gives the year 2030.
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const date = Date.parse(text);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, date - now);
}

/** Resolves after ms. Rejects with signal.reason when the signal is aborted (AR7). */
export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
