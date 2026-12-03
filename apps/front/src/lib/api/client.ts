import type { SuccessResponse } from "@repo/shared";
import {
  ApiError,
  apiErrorFromFetchError,
  apiErrorFromResponse,
  type FailedRequest,
} from "./api-error";
import { setServerReachable } from "../connection-status";
import { logApiError, logApiRetry } from "./api-log";
import { maxRetries, retryDelay, shouldRetry, wait } from "./retry";

// The API layer: one call to the back app (openspec change 261201-1412, AC1–AC5, AC9).
// The retry: openspec change 261201-1414.
// Overview: docs/api-layer-client.md.

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type QueryValue = string | number | boolean;

export interface RequestOptions {
  /** Added to the URL. `undefined` and `null` are skipped. An array gives repeated keys. */
  query?: Record<string, QueryValue | QueryValue[] | null | undefined>;
  /** Replace the default headers. */
  headers?: Record<string, string>;
  /** Cancels the call. */
  signal?: AbortSignal;
  /** The time limit of one attempt. Default 30 000. */
  timeoutMs?: number;
  /** false: no retry. true: 3 retries. A number: the maximum count. Default: 3 for GET, PUT, DELETE; 0 for POST, PATCH. */
  retry?: boolean | number;
}

const DEFAULT_BASE_URL = "http://localhost:3000";
const DEFAULT_TIMEOUT_MS = 30_000;

function buildUrl(path: string, query: RequestOptions["query"] = {}): string {
  // Read at each call, so that the tests can change it (AC2).
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_BASE_URL;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, String(item));
    }
  }
  const search = params.toString();
  return search ? `${baseUrl}${path}?${search}` : `${baseUrl}${path}`;
}

function buildHeaders(
  hasBody: boolean,
  callHeaders: RequestOptions["headers"] = {},
): Headers {
  const headers = new Headers({ Accept: "application/json" });
  if (hasBody) headers.set("Content-Type", "application/json");
  // `Headers` ignores the case of a name, so `accept` also replaces `Accept`.
  for (const [name, value] of Object.entries(callHeaders))
    headers.set(name, value);
  return headers;
}

/** The body as JSON, or `undefined` when it is empty or not JSON. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isSuccessResponse<T>(body: unknown): body is SuccessResponse<T> {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { success?: unknown }).success === true
  );
}

interface Attempt {
  method: HttpMethod;
  url: string;
  headers: Headers;
  body: string | undefined;
  signal: AbortSignal | undefined;
  timeoutMs: number;
  failedRequest: FailedRequest;
}

/** Sends one attempt with its own time limit. Throws an `ApiError`, or the reason of a cancel. */
async function sendAttempt<T>(attempt: Attempt): Promise<T> {
  const { signal, failedRequest } = attempt;
  const timeout = new AbortController();
  const timer = setTimeout(
    () =>
      timeout.abort(
        new DOMException("The request took too long.", "TimeoutError"),
      ),
    attempt.timeoutMs,
  );

  try {
    const response = await fetch(attempt.url, {
      method: attempt.method,
      headers: attempt.headers,
      body: attempt.body,
      signal: signal
        ? AbortSignal.any([signal, timeout.signal])
        : timeout.signal,
    });
    const json = parseJson(await response.text());

    if (response.status === 204) return null as T;
    if (response.ok && isSuccessResponse<T>(json)) return json.data;
    throw apiErrorFromResponse(response, json, failedRequest);
  } catch (error) {
    // A cancel is not an error of the app: give the reason of the caller.
    if (signal?.aborted) throw signal.reason;
    if (error instanceof ApiError) throw error;
    throw apiErrorFromFetchError(error, timeout.signal.aborted, failedRequest);
  } finally {
    clearTimeout(timer);
  }
}

/** The end of a failed call tells the connection status (openspec change 261203-1044, CB3). */
function setServerStatus(error: ApiError): void {
  if (error.code === "NETWORK_ERROR") setServerReachable(false);
  // Each response shows that the server answers. A timeout (status 0) can be a slow server.
  else if (error.status !== 0) setServerReachable(true);
}

/** Sends one call and gives the `data` of the success response, or throws an `ApiError`. */
export async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const { signal } = options;
  signal?.throwIfAborted();

  const attempt: Attempt = {
    method,
    url: buildUrl(path, options.query),
    headers: buildHeaders(body !== undefined, options.headers),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    failedRequest: { method, location: path.split("?")[0] },
  };
  const max = maxRetries(method, options.retry);
  const startedAt = Date.now();

  for (let attemptNumber = 1; ; attemptNumber++) {
    try {
      const data = await sendAttempt<T>(attempt);
      setServerReachable(true);
      return data;
    } catch (error) {
      // A cancel: no retry and no log.
      if (signal?.aborted || !(error instanceof ApiError)) throw error;

      if (attemptNumber > max || !shouldRetry(error)) {
        // One entry for each failed call, after the last attempt (AR8).
        logApiError(error, {
          attempts: attemptNumber,
          durationMs: Date.now() - startedAt,
        });
        setServerStatus(error);
        throw error;
      }

      const delay = retryDelay(attemptNumber, error);
      logApiRetry(error, { retry: attemptNumber, max, delayMs: delay });
      await wait(delay, signal); // A cancel rejects here (AR7).
    }
  }
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>("GET", path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>("DELETE", path, undefined, options),
};
