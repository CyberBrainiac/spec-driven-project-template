# Frontend error handling

This page shows how the front app catches, logs and shows errors. Use it as the plan for the errors of each new feature (§6). The specs (§8) hold the code shapes and the test scenarios.

Status: implemented. The 4 changes `261203-1041` to `261203-1044` are archived. Their requirements are in the specs [`front-logging`](../openspec/specs/front-logging/spec.md), [`front-error-ui`](../openspec/specs/front-error-ui/spec.md), [`query-cache`](../openspec/specs/query-cache/spec.md) and [`api-client`](../openspec/specs/api-client/spec.md). The items of §7 have a decision and no change yet.

- The back side is in [`backend-error-handling.md`](backend-error-handling.md). The API layer (`ApiError`, `logApiError()`, the retry, React Query) is in [`api-layer-client.md`](api-layer-client.md). This page does not repeat them. When their decisions change, update §4 and §5.
- **Expected error**: an error that can happen when the code is correct, for example no internet, a validation error or `404`. The code catches it and shows a message.
- **Uncaught error**: an error that no code catches. It is usually a bug.
- **Catch point**: a place in the front code that gets errors and gives them to the log.
- **Client error report**: the plain object that `reportClientError()` makes for one error (§4.2).

The glossary is in `openspec/README.md` §10.

## 1. Big picture

Each error has 2 jobs. The code keeps them apart:

| Job            | For whom      | Code                                                                       |
| -------------- | ------------- | -------------------------------------------------------------------------- |
| Log the error  | The developer | The catch points (§3) and `reportClientError()` (§4). One entry per error. |
| Show a message | The customer  | The feature code with `getErrorMessage()` and the UI parts (§5)            |

An error can need one job, both jobs or no job:

| Error                                                   | Log?         | Show?                        |
| ------------------------------------------------------- | ------------ | ---------------------------- |
| A bug in a component (`TypeError`)                      | yes          | yes, a short generic message |
| The back app returns `404` for a vacancy                | yes (`warn`) | yes                          |
| A required form field is empty (the browser checks it)  | no           | yes                          |
| A bug in a click handler that has no effect on the page | yes          | no                           |
| The customer leaves the page, and the request stops     | no           | no                           |

The log side:

```mermaid
flowchart LR
  subgraph points["Catch points"]
    P1["API layer"]
    P2["React Query onError"]
    P3["error.tsx,<br/>global-error.tsx"]
    P4["window listeners"]
    P5["try/catch in<br/>feature code"]
  end
  R["reportClientError()"]
  LOG["logger"]
  OUT["Browser console<br/>or terminal"]
  P1 -- "logApiError()" --> LOG
  P2 --> R
  P3 --> R
  P4 --> R
  P5 --> R
  R --> LOG
  LOG --> OUT
```

- It is the same idea as `toAppError()` and `logError()` in the back app. Each catch point gives the error to one function, which writes the entry.
- The API layer keeps its own entry (`logApiError()`, change `261201-1413`). It marks the error as reported, so a later catch point writes no second entry (§4.3).
- Next.js prints the errors of the Next server in the terminal by itself. The front app adds nothing there now (§3.1, row 7).

## 2. Parts

| Part                                                                  | Where                                             | Job                                                               | Change                       |
| --------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------- |
| `reportClientError()`, `markErrorReported()`, `toClientErrorReport()` | `apps/front/src/lib/errors/report-error.ts`       | Writes one entry for each error, in one shape                     | `261203-1041`                |
| `installGlobalErrorListeners()`                                       | `apps/front/src/lib/errors/global-listeners.ts`   | Catches the uncaught errors of the browser                        | `261203-1041`                |
| `instrumentation-client.ts`                                           | `apps/front/src/instrumentation-client.ts`        | Installs the listeners before React starts                        | `261203-1041`                |
| `makeQueryClient()` with `QueryCache` and `MutationCache`             | `apps/front/src/lib/query-client.ts`              | Reports the errors of a `queryFn` and a `mutationFn`              | `261201-1415`, `261203-1041` |
| `logApiError()`                                                       | `apps/front/src/lib/api/api-log.ts`               | Writes the entry of a failed call and marks the error as reported | `261201-1413`, `261203-1041` |
| `logger`                                                              | `apps/front/src/lib/logger.ts`                    | The one way to write to the console                               | `261201-1413`                |
| `ErrorScreen`                                                         | `apps/front/src/components/error-screen.tsx`      | The screen of a page that cannot render                           | `261203-1042`                |
| `error.tsx`, `global-error.tsx`, `not-found.tsx`                      | `apps/front/src/app/`                             | The error files of Next.js                                        | `261203-1042`                |
| `getErrorMessage()`                                                   | `apps/front/src/lib/errors/error-message.ts`      | Gives the text of an error for the customer                       | `261203-1043`                |
| `ErrorBlock`                                                          | `apps/front/src/components/error-block.tsx`       | Shows the text and "Try again" in place of data that did not load | `261203-1043`                |
| `getConnectionStatus()`, `setServerReachable()`                       | `apps/front/src/lib/connection-status.ts`         | Knows if the browser is offline or the back app does not answer   | `261203-1044`                |
| `ConnectionBanner`                                                    | `apps/front/src/components/connection-banner.tsx` | Shows the connection status at the top of each page               | `261203-1044`                |

## 3. Catch points

### 3.1 Where each error is caught

No single place sees each error. The front app has these catch points:

| #   | Catch point                                                       | File                                      | Catches                                                             | Then                                                                                      |
| --- | ----------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | API layer                                                         | `src/lib/api/`                            | Each failed call to the back app                                    | `logApiError()` writes the entry and marks the error as reported                          |
| 2   | React Query `onError`                                             | `src/lib/query-client.ts`                 | Each error of a `queryFn` or a `mutationFn`                         | `reportClientError(error, 'query')` or `'mutation'`. An `ApiError` has its entry already. |
| 3   | `try/catch` in feature code                                       | An event handler, a hook, a Server Action | Expected errors that the code shows                                 | `reportClientError(error, 'handled')`, only when the developer must know                  |
| 4   | `error.tsx`                                                       | `src/app/error.tsx`                       | Errors during render, in Client Components and in Server Components | `ErrorScreen` reports with `'boundary'`                                                   |
| 5   | `global-error.tsx`                                                | `src/app/global-error.tsx`                | Errors in the root `layout.tsx`                                     | The same as row 4                                                                         |
| 6   | Listeners of the `window` events `error` and `unhandledrejection` | `src/instrumentation-client.ts`           | A throw in an event handler or a timer, a promise with no `catch`   | `reportClientError(error, 'window.error')` or `'unhandledrejection'`                      |
| 7   | `onRequestError()` (later)                                        | `src/instrumentation.ts`                  | Errors on the Next server                                           | Next.js prints them by itself. The hook only sends them to a service later (§7).          |

Why each row exists:

- Row 2: React Query catches each error of a `queryFn` and keeps it in the state of the query. No listener sees it. Without row 2, a bug in a `queryFn` (not an `ApiError`) has no entry.
- Row 6: an error boundary (`error.tsx`) does not catch an error in an event handler, a timer or a promise. `instrumentation-client.ts` runs before React starts, so the listeners also catch the first errors of the page.
- Row 6: the listeners do not stop the default action of the event. The browser and the error overlay of Next.js still show their own line. Our entry adds the page and the same format as the other entries, and it is the one place for a sender later.
- A Server Component error goes to the terminal (Next.js) and to `error.tsx`. In production the browser gets a generic message and a `digest`. The error screen shows the `digest` as "Error ID", and the terminal line has the same `digest`.

### 3.2 What no catch point sees

- The JavaScript bundle does not load (a network failure, or an extension blocks it).
- The browser stops a tab that uses too much memory.
- A script of another origin throws. The browser gives only `Script error.` with no details.

## 4. Report and log

### 4.1 Steps of `reportClientError()`

```mermaid
flowchart TD
  S(["reportClientError(error, source)"]) --> Q1{"cancel?"}
  Q1 -- "yes" --> A1["skip: cancel"]
  Q1 -- "no" --> Q2{"known noise?"}
  Q2 -- "yes" --> A2["skip: noise"]
  Q2 -- "no" --> Q3{"reported already?"}
  Q3 -- "yes" --> A3["skip: one entry"]
  Q3 -- "no" --> B["toClientErrorReport()"]
  B --> C["logger.warn or logger.error"]
  C --> D["add the error to<br/>the reported set"]
  A1 --> E(["Return"])
  A2 --> E
  A3 --> E
  D --> E
```

### 4.2 Client error report

```ts
type ClientErrorSource = 'query' | 'mutation' | 'boundary' | 'window.error' | 'unhandledrejection' | 'handled';

interface ClientErrorReport {
  source: ClientErrorSource;
  name: string; // 'TypeError', or 'UnknownError' for a value that is not an Error
  message: string;
  stack?: string;
  path?: string; // the page path with no query string; absent on the Next server
  time: string; // ISO 8601
  digest?: string; // the ID of a Next server error
  api?: { method: HttpMethod; location: string; status: number; code: ErrorCode };
}
```

- It is a type of the front app. It moves to `@repo/shared` only when the back app receives it (§7, error tracking).
- The page path has no query string and no hash, so a token in the URL does not go to the log.

### 4.3 Rules

| Rule                                                                                                                                                     | Reason                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| One entry for each error object. A `WeakSet` keeps each reported object. `logApiError()` adds its `ApiError` with `markErrorReported()`.                 | One failed call can reach the API layer, then React Query, then `error.tsx`. React runs effects 2 times in development. |
| No entry for a cancel (`AbortError`).                                                                                                                    | A cancel is not an error: the customer left the page, or the code stopped an old request.                               |
| No entry for known noise: `ResizeObserver loop …`, `Script error.`, a stack from `chrome-extension://`, `moz-extension://` or `safari-web-extension://`. | These are not bugs of the app.                                                                                          |
| `reportClientError()` never throws.                                                                                                                      | An error in the error code must not hide the first error or start a loop with the listeners.                            |
| The report has only the fields of §4.2: no query string, no headers, no form values.                                                                     | The app keeps HR contacts, which are personal data. A sender can send the report to a service later.                    |
| The name is `reportClientError()`, not `reportError()`.                                                                                                  | Browsers have a global `reportError()`. A missing import calls it, and TypeScript shows no error.                       |

### 4.4 Levels and format

| Error                                                                         | Level    | Written by            |
| ----------------------------------------------------------------------------- | -------- | --------------------- |
| A failed call with a status of 400 to 499                                     | `warn`   | `logApiError()`       |
| A failed call with each other status (0, 5xx)                                 | `error`  | `logApiError()`       |
| Sources `query`, `mutation`, `boundary`, `window.error`, `unhandledrejection` | `error`  | `reportClientError()` |
| Source `handled`                                                              | `warn`   | `reportClientError()` |
| A cancel, noise                                                               | no entry | –                     |
| An error on the Next server                                                   | `error`  | Next.js               |

One line to read fast, then the report object to open in the console:

```text
[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)
[query] TypeError: data.map is not a function on /vacancies
[boundary] Error: An error occurred in the Server Components render. (digest 2853510237) on /vacancies
[handled] NotAllowedError: Write permission denied. on /companies/7
```

## 5. What the customer sees

### 5.1 Choose the place for a message

| Pattern        | Use it for                                     | It stays until              | Example                        | Built by       |
| -------------- | ---------------------------------------------- | --------------------------- | ------------------------------ | -------------- |
| Inline message | A problem of one field or one form             | The customer fixes it       | "Enter a URL." under the field | The first form |
| Error block    | One part of the page cannot load its data      | "Try again" works           | A vacancy list did not load    | `261203-1043`  |
| Banner         | A state of the whole app                       | The state ends              | No internet                    | `261203-1044`  |
| Toast          | Short feedback after an action of the customer | The close button (error)    | "Cannot save. Try again."      | Later (§7)     |
| Dialog         | Something that must stop the customer          | The customer answers        | Changes that are not saved     | Later (§7)     |
| Error screen   | The page cannot render                         | "Try again" or another page | `error.tsx`, `not-found.tsx`   | `261203-1042`  |

```mermaid
flowchart TD
  S(["An error reaches the UI code"]) --> Q0{"cancel?"}
  Q0 -- "yes" --> A0["show nothing"]
  Q0 -- "no" --> Q1{"problem of<br/>a form field?"}
  Q1 -- "yes" --> A1["inline message<br/>under the field"]
  Q1 -- "no" --> Q2{"data of the page<br/>or area missing?"}
  Q2 -- "yes" --> A2["error block with<br/>Try again"]
  Q2 -- "no" --> Q3{"state of the whole app?"}
  Q3 -- "yes" --> A3["banner until<br/>the state ends"]
  Q3 -- "no" --> Q4{"customer just<br/>started an action?"}
  Q4 -- "yes" --> A4["message next to the action<br/>(toast later)"]
  Q4 -- "no" --> A5["log only"]
  A0 --> E(["Done"])
  A1 --> E
  A2 --> E
  A3 --> E
  A4 --> E
  A5 --> E
```

### 5.2 The text of an error

`getErrorMessage(error)` gives the text. Each UI part uses it. The checks run in this order:

| Error                                   | Text                                                                                        | Reason                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Not an `ApiError` (a bug)               | The default message of `INTERNAL_SERVER_ERROR`: "Sorry, something bad happened. Try again." | The message of a bug is for the developer.                                           |
| `ApiError` with a status of 400 to 499  | `error.message`                                                                             | The back app writes 4xx messages for the customer (`backend-error-handling.md` §4).  |
| `ApiError` with status 0 (no response)  | `error.message`: the default message of `NETWORK_ERROR` or `TIMEOUT`                        | The API layer sets it.                                                               |
| `ApiError` with each other status (5xx) | The default message of `error.code` in `ERROR_TABLE`                                        | In development, the back app sends the real message of a 500, with internal details. |

- Never show a stack, or the message of a bug.
- Do not show an error code as the main text. Show what the customer can do.
- Keep what the customer typed. A failed save does not clear the form.

### 5.3 Screens and texts

| Situation                                               | The customer sees                                                                                                 | Change        |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------- |
| A page throws during render                             | Error screen: "Something went wrong.", "Try again", "Go to the home page". "Error ID: …" for a Next server error. | `261203-1042` |
| The root layout throws                                  | The same screen, on a page with its own `<html>` and `<body>` (`global-error.tsx`)                                | `261203-1042` |
| The page does not exist, or the code calls `notFound()` | "This page does not exist." and "Go to the home page"                                                             | `261203-1042` |
| An area cannot load its data                            | Error block: the text of §5.2 and "Try again"                                                                     | `261203-1043` |
| No internet                                             | Banner: "You are offline. Some data can be old."                                                                  | `261203-1044` |
| The back app does not answer                            | Banner: "Cannot reach the server. Try again later." It goes away at the next response.                            | `261203-1044` |

How the front app knows that the back app does not answer: a call ends with `NETWORK_ERROR` (after its retries) while the browser is online. A timeout does not show the banner, because a slow server still answers. The Next.js hook `useOffline()` is not used: it sees only the requests to the Next server, not the calls to the back app.

### 5.4 Each error type

| Error                                                                          | Catch point (§3.1)   | The customer sees                                                                    |
| ------------------------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------ |
| Business error: `RESOURCE_NOT_FOUND`, `RESOURCE_ALREADY_EXISTS`, `BAD_REQUEST` | 1, then feature code | The message of the back app in an error block or next to the action                  |
| `VALIDATION_FAILED`                                                            | 1, then feature code | The message next to the form. Later: under each field (§7)                           |
| `UNAUTHORIZED`, `FORBIDDEN`                                                    | 1                    | Later, with sign-in (§7)                                                             |
| `TOO_MANY_REQUESTS`, a server error (5xx)                                      | 1, after the retries | The text of §5.2 and "Try again"                                                     |
| Network error                                                                  | 1                    | The banner, and the error block of the area                                          |
| Timeout                                                                        | 1                    | "The request took too long. Try again later."                                        |
| Cancel                                                                         | –                    | Nothing                                                                              |
| A bug during render                                                            | 4 or 5               | The error screen                                                                     |
| A bug in a `queryFn` or a `mutationFn`                                         | 2                    | The error block with the generic text                                                |
| A throw in an event handler or a timer, a promise with no `catch`              | 6                    | Nothing. When the action failed, the handler catches the error and shows it (row 3). |
| A Server Component error                                                       | Next.js, then 4      | The error screen with "Error ID"                                                     |
| `notFound()`                                                                   | `not-found.tsx`      | The "does not exist" screen. No entry.                                               |
| Hydration mismatch                                                             | React logs it        | Nothing: React renders the part again in the browser                                 |
| Noise (§4.3)                                                                   | –                    | Nothing                                                                              |

## 6. Rules for feature code

Use these rules when you write a new feature:

| #   | Case                          | Rule                                                                                                                                                                                                      |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A query in a Client Component | Render `<ErrorBlock error={error} onRetry={() => refetch()} />` in place of the data. Give no `onRetry` when a retry cannot help (`404`).                                                                 |
| 2   | A mutation (save, delete)     | Show `getErrorMessage(error)` next to the form or the button. Keep the values of the form. Later a toast (§7).                                                                                            |
| 3   | A Server Component            | Handle expected errors in the component: call `notFound()` for `RESOURCE_NOT_FOUND`, or render a message. Throw only bugs. In production a thrown error reaches `error.tsx` with no class and no message. |
| 4   | A Server Action               | Return an expected error as a value, for example `{ error: getErrorMessage(e) }`. The Client Component shows it with `useActionState`.                                                                    |
| 5   | `notFound()` and `redirect()` | Call them outside a `try` block, or call `unstable_rethrow(error)` first in the `catch` block. They throw a special error, and a `catch` stops them.                                                      |
| 6   | An event handler              | Put the action in `try/catch` and show the message. Call `reportClientError(error, 'handled')` only when the developer must know and the error is not an `ApiError`.                                      |
| 7   | A route folder                | Add its own `error.tsx` only when the folder must keep its layout parts on the screen, or show another text. It renders `ErrorScreen`.                                                                    |
| 8   | Log                           | Use `logger` or `reportClientError()`, never `console.*`. Never log tokens, cookies, form values or HR contacts.                                                                                          |

A Client Component with a query:

```tsx
'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ErrorBlock } from '@/components/error-block';

export function VacancyList() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['vacancies'],
    queryFn: ({ signal }) => api.get<Vacancy[]>('/vacancies', { signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  return <ul>{data.map((v) => <li key={v.id}>{v.title}</li>)}</ul>;
}
```

A Server Component with an expected error:

```tsx
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

export default async function VacancyPage({ params }: PageProps<'/vacancies/[id]'>) {
  const { id } = await params;
  const vacancy = await api.get<Vacancy>(`/vacancies/${id}`).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === 'RESOURCE_NOT_FOUND') return null;
    throw error; // a bug or a server error: error.tsx shows it
  });
  if (!vacancy) notFound(); // outside the catch (rule 5)
  return <h1>{vacancy.title}</h1>;
}
```

An event handler with a handled error:

```tsx
async function copyContact(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    setMessage('Cannot copy. Select the text and copy it.');
    reportClientError(error, 'handled');
  }
}
```

## 7. Later: decisions for future changes

| Item                      | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Reason                                                                                                                                                        | Build it when                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Toasts                    | Sonner, with one `<Toaster />` in the root layout. A toast is only feedback after an action of the customer. An error toast stays until the customer closes it. A success toast is optional. One error gives one toast. `MutationCache` `onError` shows a toast for each failed mutation, and `meta: { toast: false }` turns it off. `QueryCache` `onError` shows a toast only when the query has data already (a refresh failed). The API layer never shows a toast. | A toast moves and goes away, so the customer can miss it. Never use it for an error that the customer must fix. A first load that fails shows an error block. | The first save action                                        |
| Messages under each field | The back app adds `details.fields`, for example `{ name: ['...'], url: ['...'] }`. The form shows each text under its field.                                                                                                                                                                                                                                                                                                                                          | Today `details.validation` is a list of texts with no field names. `backend-error-handling.md` §3 allows a new key.                                           | The first form                                               |
| New version banner        | A chunk that does not load writes a `warn` entry. Its name is `ChunkLoadError`, or its text is like `Failed to load chunk` (check the real text). The banner shows "A new version is available." with "Reload". Set `deploymentId` in `next.config.ts` (for example the git commit).                                                                                                                                                                                  | An open tab has old code after a deploy. With `deploymentId`, Next.js reloads the page at the next navigation.                                                | The first deploy                                             |
| Error tracking            | Not now. Then start with the free plan of Sentry (`@sentry/nextjs`). The sender goes into `reportClientError()`. `onRequestError()` calls `Sentry.captureRequestError` and writes no console line. Build an own `POST /client-errors` only to learn: batches, `keepalive` or `sendBeacon()` (64 KiB), a DTO, a body limit, `@nestjs/throttler`, `logError()` with the source `client`, and each report is untrusted text.                                             | No deploy and no other user yet: you see your own console. The project has no database for the reports. A public endpoint needs security work first.          | Another person uses the app, or a bug that you cannot repeat |
| Sign-in errors            | `401` opens the sign-in page, then the same page again. `403` shows a "no access" block.                                                                                                                                                                                                                                                                                                                                                                              | –                                                                                                                                                             | The sign-in change                                           |
| Slow request              | "Still loading…" next to the spinner after 5 seconds.                                                                                                                                                                                                                                                                                                                                                                                                                 | The customer knows that the app still works.                                                                                                                  | The first slow page                                          |
| Part of a result          | A banner above the list: "LinkedIn did not answer. The list can be incomplete."                                                                                                                                                                                                                                                                                                                                                                                       | The back app tells which job site failed.                                                                                                                     | The vacancy search                                           |
| Failed background job     | An item in the notification list, not a toast. The notification list (new vacancies) is a separate feature.                                                                                                                                                                                                                                                                                                                                                           | The customer did not start the action, so a toast has no context.                                                                                             | The scheduled search                                         |
| Browser APIs              | Clipboard `NotAllowedError`: "Cannot copy. Select the text and copy it." Storage `QuotaExceededError` or `SecurityError`: no message, the app works with no saved value. Blocked notifications: a hint how to allow them.                                                                                                                                                                                                                                             | –                                                                                                                                                             | The first feature that uses the API                          |
| One broken widget         | `catchError()` of `next/error` around one card.                                                                                                                                                                                                                                                                                                                                                                                                                       | One broken card does not replace the full page.                                                                                                               | The first page with independent widgets                      |
| Changes not saved         | The `beforeunload` dialog of the browser when the form has changes.                                                                                                                                                                                                                                                                                                                                                                                                   | –                                                                                                                                                             | The first long form                                          |

## 8. Specs

| Order | Change                                                                                                              | Contents                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1     | [`261203-1041`](../openspec/changes/archive/261203-1041-error-report/proposal.md) Report of each front error        | `reportClientError()`, the window listeners, `instrumentation-client.ts`, React Query `onError` |
| 2     | [`261203-1042`](../openspec/changes/archive/261203-1042-error-screens/proposal.md) Error screens                    | `ErrorScreen`, `error.tsx`, `global-error.tsx`, `not-found.tsx`                                 |
| 3     | [`261203-1043`](../openspec/changes/archive/261203-1043-error-messages/proposal.md) Error messages for the customer | `getErrorMessage()`, `ErrorBlock`                                                               |
| 4     | [`261203-1044`](../openspec/changes/archive/261203-1044-connection-banner/proposal.md) Connection banner            | The connection status, the API layer signal, `ConnectionBanner`                                 |
