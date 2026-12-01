# Design — 261201-1412 API client: request and response unwrap

The overview, the diagrams and the examples are in [`docs/api-layer-client.md`](../../../docs/api-layer-client.md). This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                                                               | Reason                                                                                                                                                                                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1  | The API layer uses the native `fetch` with one small wrapper, `request()`. It uses no HTTP library.                                                                                                                                                                                                                                                                                                    | No new package. Next.js sends the same `fetch` GET only one time in one server render (memoization). `AbortSignal` is the standard way to cancel. An HTTP library has no retry by our error codes, so it saves little code.                                                                                                        |
| AC2  | The same functions run in the browser and in Server Components. The base URL is `process.env.NEXT_PUBLIC_API_URL`, or `http://localhost:3000` when it is not set. `request()` reads it at each call.                                                                                                                                                                                                   | One absolute URL works on both sides. Next.js puts each `NEXT_PUBLIC_` value into the browser bundle at build time. A read at each call lets the tests change the value.                                                                                                                                                           |
| AC3  | `api` has the methods `get`, `post`, `put`, `patch` and `delete`. The request options are `query`, `headers`, `signal` and `timeoutMs`. The body is JSON. Each request has `Accept: application/json`. A request with a body also has `Content-Type: application/json`. The headers of the call replace the default headers.                                                                           | JSON only now. File upload and download come later. The sign-in change adds its header through `headers`, or adds a hook list then.                                                                                                                                                                                                |
| AC4  | The query skips the values `undefined` and `null`. An array becomes repeated keys: `tag=react&tag=node`.                                                                                                                                                                                                                                                                                               | Express 5 in the back app reads repeated keys as an array. The text `undefined` in a URL is a bug.                                                                                                                                                                                                                                 |
| AC5  | A response with a 2xx status and a body with `success: true` gives `body.data`. A `204` gives `null`.                                                                                                                                                                                                                                                                                                  | The front code needs only the data. `statusCode` of the body repeats the HTTP status. The back app sends `data: null` for a handler with no result (change `261126-1155`), so `null` is the same "no data" value.                                                                                                                  |
| AC6  | The code of an `ApiError` for a response: (1) `metadata.errorCode` when `isErrorCode()` is true. (2) Else `CODE_BY_STATUS` of the HTTP status. (3) Else `BAD_REQUEST` for 400–499, and `INTERNAL_SERVER_ERROR` for each other status. `ERROR_TABLE` gets `NETWORK_ERROR` (table status 503, retryable) and `SERVICE_UNAVAILABLE` (503, retryable). `CODE_BY_STATUS` gets `503: 'SERVICE_UNAVAILABLE'`. | The order agrees with `toAppError()` in the back app (rules 2, 4 and 5 of the requirement "Code of an HTTP exception"). Then the `retryable` flag works the same in both apps. The table status of `NETWORK_ERROR` is a valid HTTP status. So a `CustomException` with this code cannot make the back app reply with the status 0. |
| AC7  | `status` is the HTTP status of the response. With no response, it is `0`. `message` is the `message` of an error response. Else it is `HTTP_STATUS_MESSAGES` of the status, else the default message of the code. `details` comes from the error response. `retryable` comes from `ERROR_TABLE`.                                                                                                       | The back app already makes the message safe for the customer (change `261126-1154`). This is the rule of `docs/backend-error-handling.md` §9. The status 0 tells "no response" apart from a real 5xx answer.                                                                                                                       |
| AC8  | A response is an "API response" when the body is JSON and has the field `success`. A 2xx response that is not an API response becomes an `ApiError` with `INTERNAL_SERVER_ERROR`, the HTTP status and the default message.                                                                                                                                                                             | The back app wraps each JSON result (change `261126-1155`). Another body means a wrong URL or the page of a proxy. Such a body must not go to the UI as data.                                                                                                                                                                      |
| AC9  | Each attempt has its own `AbortController`. A `setTimeout` of `timeoutMs` (default 30 000) aborts it with a `DOMException` named `TimeoutError`. The signal of the caller also aborts it (`AbortSignal.any()`). A cancel by the caller rejects with `signal.reason`, not with an `ApiError`. A timeout gives `TIMEOUT`. A `TypeError` of `fetch` gives `NETWORK_ERROR`.                                | React Query and the cleanup of `useEffect` cancel with a signal. A cancel is not an error of the app. A `setTimeout` works with the fake timers of Vitest. The browser gives one `TypeError` for no internet, a stopped server and a CORS block, so the code cannot tell them apart.                                               |
| AC10 | `configureApp(app)` in `apps/back/src/configure-app.ts` calls `app.enableCors()` with `origin: [process.env.CORS_ORIGIN ?? 'http://localhost:3001']` and `exposedHeaders: ['Retry-After']`. `main.ts` and the e2e test call it.                                                                                                                                                                        | A list as `origin` makes the `cors` package send `Access-Control-Allow-Origin` only to that origin. The browser shows a header of another origin to the code only when the server exposes it, and change `261201-1414` reads `Retry-After`. The e2e tests do not run `main.ts`.                                                    |
| AC11 | The front app gets Vitest 4. `apps/front/vitest.config.ts` uses the environment `node`, `globals: true`, the alias `@` for `src` and the alias `@repo/shared` for `packages/shared/src/index.ts`. The tests replace `fetch` with `vi.stubGlobal()`.                                                                                                                                                    | The same runner and the same rules as the back app. The API layer has no React code, so it needs no browser environment. The tests need no build of the shared package.                                                                                                                                                            |
| AC12 | Files: `client.ts` (`request()`, `api`), `api-error.ts` (`ApiError` and the functions that make it), `index.ts` (exports `api`, `ApiError` and the types). A feature later adds `src/lib/api/<feature>.ts` with typed functions, for example `getVacancy(id)`.                                                                                                                                         | One small file for each job. The feature files keep the client small. Front code imports from `@/lib/api`.                                                                                                                                                                                                                         |

## 2. Shapes

### 2.1 Error codes (AC6)

`packages/shared/src/error-codes.ts` gets 2 rows and one `CODE_BY_STATUS` key:

| Code                  | Table status | Default message                                                               | Retryable |
| --------------------- | ------------ | ----------------------------------------------------------------------------- | --------- |
| `NETWORK_ERROR`       | 503          | `Cannot reach the server. Try again later.`                                   | yes       |
| `SERVICE_UNAVAILABLE` | 503          | `HTTP_STATUS_MESSAGES[503]`: `The service is not available. Try again later.` | yes       |

- Only the front app makes `NETWORK_ERROR`. The back app does not throw it. Its `ApiError` has the status 0 (AC7), not the table status.
- `CODE_BY_STATUS[503]` is `SERVICE_UNAVAILABLE`. So a `ServiceUnavailableException` in the back app gets `SERVICE_UNAVAILABLE` and `retryable: true`. Before this change, it got `INTERNAL_SERVER_ERROR` with the status 503.
- The comment of `AppError.status` in `app-error.ts` gets one line: "In the front app: the status of the response, or 0 when no response came."

### 2.2 Request (AC1–AC4, AC9)

```ts
// apps/front/src/lib/api/client.ts
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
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

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
};
```

The steps of `request()`:

1. `options.signal?.throwIfAborted()`. A signal that is already aborted rejects at once, and `fetch` is not called.
2. Build the URL: base URL + `path` + the query (AC2, AC4). `path` starts with `/`.
3. Build the headers and the body (AC3).
4. Start the timer of the attempt and join the signals (AC9).
5. `await fetch(url, { method, headers, body, signal })`.
6. Read the body with `response.text()`. Parse it with `JSON.parse()` in a `try`. A body that is empty or not JSON gives `undefined`.
7. Status `204`: return `null`. A 2xx status and `success: true`: return `body.data` (AC5).
8. Else throw `apiErrorFromResponse()` (§2.3).
9. In `catch`: when the signal of the caller is aborted, throw `signal.reason`. An `ApiError` goes up with no change. Each other error becomes `apiErrorFromFetchError()`.
10. In `finally`: `clearTimeout()` of the timer.

### 2.3 `ApiError` (AC5–AC8)

```ts
// apps/front/src/lib/api/api-error.ts
/** The error of each failed call of the API layer (openspec change 261201-1412, AC5). */
export class ApiError extends Error implements AppError {
  override readonly name = 'ApiError';
  readonly code: ErrorCode;
  /** The HTTP status of the response, or 0 when no response came. */
  readonly status: number;
  readonly details?: ErrorDetails;
  readonly retryable: boolean;
  readonly source = 'http';
  readonly type = 'ApiError';
  readonly timestamp: string;
  /** The request path with no query string. */
  readonly location: string;
  readonly method: HttpMethod;
  declare readonly cause?: ErrorCause;
}
```

`ApiError` is an `Error` (it has a stack, and `instanceof ApiError` works) and an `AppError` of `@repo/shared`. Code that reads an `AppError` also reads an `ApiError`.

| Field       | Error response (`success: false`)                                                                                                                          | Response that is not an API response                                                                                                     | No response (`fetch` throws)                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `code`      | AC6 with `metadata.errorCode`                                                                                                                              | AC6 with no error code; a 2xx status gives `INTERNAL_SERVER_ERROR` (AC8)                                                                 | `TIMEOUT` for the timer of AC9, else `NETWORK_ERROR`                   |
| `status`    | The HTTP status                                                                                                                                            | The HTTP status                                                                                                                          | `0`                                                                    |
| `message`   | `body.message`                                                                                                                                             | `HTTP_STATUS_MESSAGES[status]`, else the default message of the code. A 2xx status gives the default message of `INTERNAL_SERVER_ERROR`. | The default message of the code                                        |
| `details`   | `body.details`                                                                                                                                             | absent                                                                                                                                   | absent                                                                 |
| `timestamp` | `metadata.timestamp`                                                                                                                                       | The time of the response (ISO 8601)                                                                                                      | The time of the error (ISO 8601)                                       |
| `cause`     | Only when the body has `metadata.debug` (development): `{ type: debug.exceptionType, message: body.message, stack: debug.stackTrace, cause: debug.cause }` | absent                                                                                                                                   | `{ type: error.name, message: error.message }` of the error of `fetch` |

`retryable`, `method`, `location`, `source` and `type` have the same rule in each column.

## 3. Not in this change

| Item                                                      | Where it goes                   |
| --------------------------------------------------------- | ------------------------------- |
| The console log of a failed call                          | Change `261201-1413`            |
| Retry                                                     | Change `261201-1414`            |
| React Query                                               | Change `261201-1415`            |
| File upload (`FormData`) and file download (`Blob`)       | The first feature that needs it |
| The sign-in token, `credentials: 'include'`, a hook list  | The sign-in change              |
| Typed functions of a feature (`src/lib/api/<feature>.ts`) | The first feature change        |
