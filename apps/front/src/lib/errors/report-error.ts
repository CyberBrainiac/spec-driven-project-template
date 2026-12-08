import type { ErrorCode } from "@repo/shared";
import { ApiError } from "../api/api-error";
import type { HttpMethod } from "../api/client";
import { logger } from "../logger";

// One log entry for each front error (openspec change 261203-1041, ER1–ER6).
// Overview: docs/frontend-error-handling.md §4.

export type ClientErrorSource =
  | "query" // an error of a queryFn (React Query)
  | "mutation" // an error of a mutationFn (React Query)
  | "boundary" // error.tsx or global-error.tsx
  | "window.error" // a throw that no code caught
  | "unhandledrejection" // a promise with no catch
  | "handled"; // the feature code caught the error and showed a message

export interface ClientErrorReport {
  source: ClientErrorSource;
  /** The class name, for example `TypeError`, or `UnknownError` for a value that is not an Error. */
  name: string;
  message: string;
  stack?: string;
  /** The page path with no query string and no hash. Absent on the Next server. */
  path?: string;
  /** ISO 8601. */
  time: string;
  /** The ID of a Next server error. */
  digest?: string;
  api?: {
    method: HttpMethod;
    location: string;
    status: number;
    code: ErrorCode;
  };
}

interface ErrorLike {
  name: string;
  message: string;
  stack?: unknown;
}

const UNKNOWN_ERROR = "UnknownError";
const EXTENSION_URLS = [
  "chrome-extension://",
  "moz-extension://",
  "safari-web-extension://",
];

/** Each error object that has an entry already (ER4, ER5). */
const reported = new WeakSet<object>();

/** Only an object can go into a `WeakSet`. */
function isObject(value: unknown): value is object {
  return (
    (typeof value === "object" && value !== null) || typeof value === "function"
  );
}

/** An `Error`, or an object with a string name and message, such as a `DOMException` (ER2). */
function isErrorLike(value: unknown): value is ErrorLike {
  if (value instanceof Error) return true;
  if (!isObject(value)) return false;
  const { name, message } = value as Partial<Record<string, unknown>>;
  return typeof name === "string" && typeof message === "string";
}

/** A cancel is not an error: the customer left the page, or the code stopped an old request. */
function isCancel(error: unknown): boolean {
  return isObject(error) && (error as { name?: unknown }).name === "AbortError";
}

/** Errors that are not bugs of the app (ER4). */
function isNoise(error: unknown): boolean {
  const message = isErrorLike(error)
    ? error.message
    : typeof error === "string"
      ? error
      : "";
  if (message.startsWith("ResizeObserver loop")) return true;
  // A script of another origin threw, and the browser hides its details.
  if (message === "Script error.") return true;
  const stack = isErrorLike(error) ? error.stack : undefined;
  return (
    typeof stack === "string" &&
    EXTENSION_URLS.some((url) => stack.includes(url))
  );
}

/** Turns a thrown value into the client error report (ER2). */
export function toClientErrorReport(
  error: unknown,
  source: ClientErrorSource,
): ClientErrorReport {
  const errorLike = isErrorLike(error) ? error : undefined;
  const report: ClientErrorReport = {
    source,
    name: errorLike ? errorLike.name : UNKNOWN_ERROR,
    message: errorLike ? errorLike.message : String(error),
    time: new Date().toISOString(),
  };
  if (typeof errorLike?.stack === "string") report.stack = errorLike.stack;
  // `pathname` has no query string and no hash, so a token in the URL stays out of the log.
  if (typeof window !== "undefined") report.path = window.location.pathname;
  const digest = isObject(error)
    ? (error as { digest?: unknown }).digest
    : undefined;
  if (typeof digest === "string") report.digest = digest;
  if (error instanceof ApiError) {
    report.api = {
      method: error.method,
      location: error.location,
      status: error.status,
      code: error.code,
    };
  }
  return report;
}

/** `[window.error] TypeError: data.map is not a function on /vacancies` (ER3). */
function entryLine(report: ClientErrorReport): string {
  let line = `[${report.source}] ${report.name}: ${report.message}`;
  if (report.digest) line += ` (digest ${report.digest})`;
  if (report.path) line += ` on ${report.path}`;
  return line;
}

/** Writes one entry for a front error (openspec change 261203-1041, ER1–ER6). */
export function reportClientError(
  error: unknown,
  source: ClientErrorSource,
): void {
  try {
    if (isCancel(error) || isNoise(error)) return;
    if (isObject(error) && reported.has(error)) return;

    const report = toClientErrorReport(error, source);
    // A handled error is expected: the code showed a message. Each other source is usually a bug.
    if (source === "handled") logger.warn(entryLine(report), report);
    else logger.error(entryLine(report), report);

    if (isObject(error)) reported.add(error);
  } catch {
    // An error of the console or of String(value). It must not hide the first error,
    // and a throw here would start a loop with the window listeners (ER6).
  }
}

/** Marks an error as reported with no entry. `logApiError()` calls it (ER5). */
export function markErrorReported(error: unknown): void {
  try {
    if (isObject(error)) reported.add(error);
  } catch {
    // The caller must keep its own result: a mark never throws (ER6).
  }
}
