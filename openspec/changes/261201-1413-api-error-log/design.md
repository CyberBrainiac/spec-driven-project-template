# Design — 261201-1413 Console log of a failed API call

The overview and the examples are in [`docs/api-layer-client.md`](../../../docs/api-layer-client.md) §6. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                           | Reason                                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AL1 | NEW `logger` in `apps/front/src/lib/logger.ts` with 4 methods: `debug` (`console.debug`), `info` (`console.info`), `warn` (`console.warn`), `error` (`console.error`). `debug` and `info` write only when `process.env.NODE_ENV` is not `production`. The check runs at each call. | All front code writes to the console through one module, so a later sender changes one file (`docs/frontend-error-research.md` §4.1). Next.js replaces `process.env.NODE_ENV` at build time, so the bundler removes the debug lines from production. The tests change the value. |
| AL2 | `logApiError(error, { attempts, durationMs })` in `apps/front/src/lib/api/api-log.ts`. `request()` calls it one time, just before it rejects with an `ApiError`. `durationMs` is `Date.now()` at that moment minus `Date.now()` at the start of the call.                          | One failed call gives one entry. Change `261201-1414` calls it after the last attempt. `Date.now()` works with the fake timers of Vitest.                                                                                                                                        |
| AL3 | The level is `warn` for a status of 400 to 499. It is `error` for each other status: 0 (no response), 5xx, and a 2xx that is not an API response. A cancel (the abort reason of the caller) writes nothing.                                                                        | The same levels as the back log (`docs/backend-error-handling.md` §5). A 4xx is usually an expected error that the UI shows. A cancel is not an error: the person left the page, or the code stopped an old request.                                                             |
| AL4 | The first argument is one line: `[api] <method> <location> → <status> <code> "<message>" (<n> attempt(s), <ms> ms)`. With the status 0, the line has no status. The second argument is a plain object (§2).                                                                        | The line is fast to read. The console shows an `Error` object only as a stack, so the fields go into a plain object that the developer can open.                                                                                                                                 |
| AL5 | The entry has the location with no query string. It has no request headers, no request body and no response body except `message` and `details`.                                                                                                                                   | A token can be in the query or in a header. The app keeps HR contacts, which are personal data. A later sender can send the log to a service (`docs/frontend-error-research.md` §3.4).                                                                                           |
| AL6 | `logApiError()` never throws. Its body is in a `try`/`catch` that ignores an error of the console.                                                                                                                                                                                 | The caller must get the `ApiError`, not an error of the log. The back app has the same rule for its logger (change `261124-0853`, "Safe logger").                                                                                                                                |

## 2. Shapes

```ts
// apps/front/src/lib/api/api-log.ts
export interface ApiLogContext {
  attempts: number;
  durationMs: number;
}

/** Writes one entry for a failed call (openspec change 261201-1413, AL2–AL6). */
export function logApiError(error: ApiError, context: ApiLogContext): void;
```

Examples of the first argument:

```text
[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)
[api] POST /companies → 400 VALIDATION_FAILED "The request data is not valid." (1 attempt, 85 ms)
[api] GET /vacancies → NETWORK_ERROR "Cannot reach the server. Try again later." (4 attempts, 7012 ms)
```

The second argument:

| Field        | Value                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `code`       | `error.code`                                                                                         |
| `status`     | `error.status`                                                                                       |
| `message`    | `error.message`                                                                                      |
| `details`    | `error.details`. Absent when the error has no details.                                               |
| `method`     | `error.method`                                                                                       |
| `location`   | `error.location` (no query string)                                                                   |
| `attempts`   | `context.attempts`                                                                                   |
| `durationMs` | `context.durationMs`                                                                                 |
| `timestamp`  | `error.timestamp`                                                                                    |
| `cause`      | `error.cause`. Absent when the error has no cause. In development, it has the stack of the back app. |

## 3. Not in this change

| Item                                                                 | Where it goes                                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `reportError()`, which logs each error one time for all catch points | The change of the error catch points (`docs/frontend-error-research.md` §9). Then `logApiError()` calls it. |
| A debug line for each retry                                          | Change `261201-1414`                                                                                        |
| Sending the log to a service                                         | Later (`docs/frontend-error-research.md` §5)                                                                |
