import type { SuccessResponse } from "@repo/shared";
import {
  ApiError,
  apiErrorFromFetchError,
  apiErrorFromResponse,
} from "./api-error";
import { logApiError } from "./api-log";

// The API layer: one call to the back app (openspec change 261201-1412, AC1–AC5, AC9).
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

/** Sends one call and gives the `data` of the success response, or throws an `ApiError`. */
export async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const { signal } = options;
  signal?.throwIfAborted();
  const startedAt = Date.now();

  const failedRequest = { method, location: path.split("?")[0] };
  const timeout = new AbortController();
  const timer = setTimeout(
    () =>
      timeout.abort(
        new DOMException("The request took too long.", "TimeoutError"),
      ),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const response = await fetch(buildUrl(path, options.query), {
      method,
      headers: buildHeaders(body !== undefined, options.headers),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal
        ? AbortSignal.any([signal, timeout.signal])
        : timeout.signal,
    });
    const json = parseJson(await response.text());

    if (response.status === 204) return null as T;
    if (response.ok && isSuccessResponse<T>(json)) return json.data;
    throw apiErrorFromResponse(response.status, json, failedRequest);
  } catch (error) {
    // A cancel is not an error of the app: give the reason of the caller.
    if (signal?.aborted) throw signal.reason;
    const apiError =
      error instanceof ApiError
        ? error
        : apiErrorFromFetchError(error, timeout.signal.aborted, failedRequest);
    // One entry for each failed call, and none for a cancel (openspec change 261201-1413, AL2).
    logApiError(apiError, { attempts: 1, durationMs: Date.now() - startedAt });
    throw apiError;
  } finally {
    clearTimeout(timer);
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
