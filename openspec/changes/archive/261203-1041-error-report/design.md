# Design — 261203-1041 Report of each front error

The overview is in [`docs/frontend-error-handling.md`](../../../../docs/frontend-error-handling.md) §3 and §4. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Reason                                                                                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ER1 | NEW `reportClientError(error: unknown, source: ClientErrorSource): void` in `apps/front/src/lib/errors/report-error.ts`. NEW `apps/front/src/lib/errors/index.ts` is the public entry: import from `@/lib/errors`.                                                                                                                                                                                                                                                                                                                                                                           | All catch points give each error to one function, as `logError()` in the back app. Browsers have a global `reportError()`, so a missing import of a function with that name calls it, and TypeScript shows no error.                                      |
| ER2 | NEW `toClientErrorReport(error, source)` makes the report of §2. For an `Error`, or an object with a string `name` and a string `message` (for example a `DOMException`): its `name`, `message` and `stack`. For each other value: `name` is `UnknownError`, `message` is `String(value)`, no `stack`. `path` is `window.location.pathname`; it is absent when there is no `window`. `time` is `new Date().toISOString()`. `digest` is the `digest` of the error when it is a string. `api` holds `method`, `location`, `status` and `code` of an `ApiError`. A key with no value is absent. | One shape for each entry, and for a sender later. `pathname` has no query string and no hash, so a token in the URL does not go to the log. The `digest` connects the entry with the terminal line of the Next server.                                    |
| ER3 | The level is `logger.warn` for the source `handled`, and `logger.error` for each other source. The first argument is one line: `[<source>] <name>: <message>`, then ` (digest <digest>)` when the report has a digest, then ` on <path>` when it has a path. The second argument is the report.                                                                                                                                                                                                                                                                                              | A handled error is expected: the code showed a message. Each other source is usually a bug. The order of the line is the same as the line of `logApiError()`. The console shows the stack in the report object.                                           |
| ER4 | `reportClientError()` writes no entry in these cases, in this order: (1) a cancel: an object with the `name` `AbortError`; (2) known noise: the message starts with `ResizeObserver loop`, the message is `Script error.`, or the stack contains `chrome-extension://`, `moz-extension://` or `safari-web-extension://`; (3) the object is in the reported set (a `WeakSet`). After it writes an entry, it adds the object to the set.                                                                                                                                                       | A cancel is not an error. Noise is not a bug of the app. One error can reach 2 catch points, and React runs effects 2 times in development. A value that is not an object cannot go into a `WeakSet`, so each report of it writes an entry.               |
| ER5 | NEW `markErrorReported(error: unknown): void` adds an object to the reported set with no entry. `logApiError()` calls it after its entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `logApiError()` keeps its own line (change `261201-1413`). Then React Query `onError` and `error.tsx` write no second entry for the same `ApiError`.                                                                                                      |
| ER6 | `reportClientError()` and `markErrorReported()` never throw. The body is in a `try/catch`. The `catch` has a comment with the reason (SEC-10.3).                                                                                                                                                                                                                                                                                                                                                                                                                                             | An error in the error code must not hide the first error. A throw in a listener would start a loop. `logApiError()` has the same rule (AL6).                                                                                                              |
| ER7 | NEW `installGlobalErrorListeners(): () => void` in `apps/front/src/lib/errors/global-listeners.ts`. The `error` listener reports `event.error ?? event.message` with the source `window.error`. The `unhandledrejection` listener reports `event.reason` with the source `unhandledrejection`. A second call adds no listener. The returned function removes the listeners and allows a new install. With no `window`, the function does nothing. The listeners do not call `preventDefault()`. NEW `apps/front/src/instrumentation-client.ts` calls it.                                     | An error boundary does not catch an error in an event handler, a timer or a promise. Next.js runs `instrumentation-client.ts` before React starts, so the listeners also catch the first errors. The browser and the Next.js overlay keep their own line. |
| ER8 | `makeQueryClient()` gets `queryCache: new QueryCache({ onError })`, which reports with the source `query`, and `mutationCache: new MutationCache({ onError })`, which reports with the source `mutation`.                                                                                                                                                                                                                                                                                                                                                                                    | React Query catches each error of a `queryFn` and a `mutationFn` and keeps it in its state, so no listener sees it. An `ApiError` has its entry already (ER5): only the other errors get an entry.                                                        |

## 2. Shapes

```ts
// apps/front/src/lib/errors/report-error.ts
export type ClientErrorSource =
  | 'query' // an error of a queryFn (React Query)
  | 'mutation' // an error of a mutationFn (React Query)
  | 'boundary' // error.tsx or global-error.tsx (change 261203-1042)
  | 'window.error' // a throw that no code caught
  | 'unhandledrejection' // a promise with no catch
  | 'handled'; // the feature code caught the error and showed a message

export interface ClientErrorReport {
  source: ClientErrorSource;
  name: string;
  message: string;
  stack?: string;
  path?: string;
  time: string;
  digest?: string;
  api?: { method: HttpMethod; location: string; status: number; code: ErrorCode };
}

export function toClientErrorReport(error: unknown, source: ClientErrorSource): ClientErrorReport;
/** Writes one entry for a front error (openspec change 261203-1041, ER1–ER6). */
export function reportClientError(error: unknown, source: ClientErrorSource): void;
export function markErrorReported(error: unknown): void;

// apps/front/src/lib/errors/global-listeners.ts
export function installGlobalErrorListeners(): () => void;
```

```ts
// apps/front/src/instrumentation-client.ts
import { installGlobalErrorListeners } from '@/lib/errors';

installGlobalErrorListeners();
```

Examples of the first argument:

```text
[window.error] TypeError: data.map is not a function on /vacancies
[unhandledrejection] Error: Copy failed on /vacancies
[boundary] Error: An error occurred in the Server Components render. (digest 2853510237) on /vacancies
[handled] NotAllowedError: Write permission denied. on /companies/7
```

## 3. Not in this change

| Item                                                          | Where it goes                                |
| ------------------------------------------------------------- | -------------------------------------------- |
| `error.tsx` and `global-error.tsx` with the source `boundary` | Change `261203-1042`                         |
| A sender to an error tracking service                         | Later (`docs/frontend-error-handling.md` §7) |
| `onRequestError()` in `src/instrumentation.ts`                | Later, with the sender                       |
