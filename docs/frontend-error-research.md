# Frontend error handling: research

This page is research for the front app. It answers 5 questions:

1. How do we collect and log all errors of the front app?
2. Must the front app send its errors to the back app?
3. How do we show errors to the customer later, with notification popups (toasts)?
4. Which errors must the front app handle?
5. Which errors does the customer see, other than the errors of the back app?

Status: research. The front app has no error handling code yet. Each part becomes an openspec change later (§9).

- The back app side is in [`backend-error-handling.md`](backend-error-handling.md). This page does not repeat it.
- The API layer (the `fetch` wrapper of the front app) and React Query are specified in the changes `261201-1412` to `261201-1415`. The 4 changes are implemented. Their overview is [`api-layer-client.md`](api-layer-client.md). This page agrees with them (§10).

**Client** is the program that sends a request (the front app). **Customer** is the person who uses the front app. The glossary is in `openspec/README.md` §10.

## 1. Short answers

| Question                     | Short answer                                                                                                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collect all errors           | 6 catch points. 5 of them send each error to one function, `reportError()`. Next.js logs the errors of the Next server by itself (§3).                                                          |
| Log                          | The browser console and the terminal of the Next server, through one small `logger`. The levels are the same as in the back app (§4).                                                           |
| Send errors to the back app  | Not now. Build `reportError()` now, so that a sender is one more line later. When other people use the app, start with a free error tracking service (Sentry), not with your own endpoint (§5). |
| Notification popups (toasts) | Later, with Sonner. A toast is short feedback after an action of the customer. A form error stays next to its field. A state of the whole app (no internet) uses a banner (§8).                 |
| Which errors                 | Errors of the back app, network errors, bugs in the front code, Next.js errors and errors of browser APIs. Some errors are noise: ignore them (§6).                                             |
| What else the customer sees  | No internet, the server does not answer, the page crashed, the page does not exist, a new version of the app, form checks in the browser, browser permissions (§7).                             |

## 2. Why the front app is different

The back app is one process. You own the server, and you read one log. The front app is different:

- The code runs on the computer of each customer. You cannot read the browser console of another person.
- The front app has 2 runtimes. Server Components, Server Actions and Route Handlers run on the **Next server** (`next dev`, `next start`). Client Components run in the **browser**. Each runtime has its own log.
- Errors come from more places: your code, the network, the browser, browser extensions, and old code in a tab that is open since the last deploy.
- In production, Next.js hides the message of a Server Component error from the browser. The browser gets a generic message and a `digest` (an ID). The full error is only in the log of the Next server.

```mermaid
flowchart LR
  subgraph server["Next server"]
    SC["Server Components,<br/>Server Actions"]
    TL["Terminal log"]
  end
  subgraph browser["Browser"]
    CC["Client Components"]
    BC["Browser console"]
  end
  BACK["Back app (NestJS)"]
  SC -- "fetch" --> BACK
  SC -- "HTML and RSC data" --> CC
  SC -- "errors" --> TL
  CC -- "fetch" --> BACK
  CC -- "errors" --> BC
```

Each error has 2 jobs. Keep them apart in the code:

| Job            | For whom      | Example                                                                   |
| -------------- | ------------- | ------------------------------------------------------------------------- |
| Log the error  | The developer | `[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found"` |
| Show a message | The customer  | "Vacancy 42 not found" on the page                                        |

An error can need one job, both jobs or no job:

| Error                                                                         | Log?         | Show?                        |
| ----------------------------------------------------------------------------- | ------------ | ---------------------------- |
| A bug in a component (`TypeError`)                                            | yes          | yes, a short generic message |
| The back app returns `404` for a vacancy                                      | yes (`warn`) | yes                          |
| A required form field is empty (the browser checks it)                        | no           | yes                          |
| An error in a click handler that has no effect for the customer               | yes          | no                           |
| The customer leaves the page, and the code cancels the request (`AbortError`) | no           | no                           |

Two terms of this page (Next.js uses the same split):

- **Expected error**: an error that can happen when the code is correct. Examples: no internet, a validation error, `404`. The code catches it and shows a message.
- **Uncaught error**: an error that no code catches. It is usually a bug. An error boundary or a global listener catches it.

## 3. Collect all errors

### 3.1 Catch points

No single place sees each error. The front app needs a net of 6 catch points:

| #   | Catch point                                                               | File                                         | Catches                                                                                                                                                                                 | Does not catch                                                                                |
| --- | ------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | API layer                                                                 | `apps/front/src/lib/api/` (`261201-1412`)    | Each failed call to the back app: an error response, no answer, a timeout                                                                                                               | Errors outside a call                                                                         |
| 2   | `try/catch` at the call site                                              | An event handler, a hook, a Server Action    | Expected errors that the code shows to the customer                                                                                                                                     | Errors that the code forgets to catch                                                         |
| 3   | `error.tsx` and `catchError()`                                            | A route folder, or around one part of a page | Errors during render, in Client Components and in Server Components below it                                                                                                            | Errors in event handlers, timers and promises. Errors in the `layout.tsx` of the same folder. |
| 4   | `global-error.tsx`                                                        | `src/app/global-error.tsx`                   | Errors in the root `layout.tsx`                                                                                                                                                         | The same as row 3                                                                             |
| 5   | Global listeners for the `window` events `error` and `unhandledrejection` | `src/instrumentation-client.ts`              | All other errors in the browser: a throw in a click handler or a timer, a promise with no `catch`                                                                                       | Errors on the Next server                                                                     |
| 6   | `onRequestError()`                                                        | `src/instrumentation.ts`                     | Errors on the Next server: Server Components, Server Actions, Route Handlers, proxy. Next.js already prints them in the terminal, so this hook only sends them to a service later (§5). | Errors in the browser                                                                         |

Notes:

- In Next.js 16, `error.tsx` gets the props `error` (type `unknown`) and `retry()`. `retry()` loads the data again and renders the segment again. It is stable since Next.js 16.3. Old examples use `reset()`, which only renders again, with no new data. Use `retry()`.
- `catchError()` from `next/error` (stable since Next.js 16.3) makes an error boundary for one part of a page, for example one card. Then one broken card does not replace the full page.
- React error boundaries do not catch errors in event handlers and in async code (`setTimeout`, a promise). That is why row 5 exists.
- `instrumentation-client.ts` runs after the HTML loads and before React hydration. So its listeners also catch the first errors of the page. A listener in a `useEffect` starts later and misses them. Keep the file small: Next.js shows a warning in development when it takes more than 16 ms.
- A Server Component error goes to 2 catch points: row 6 on the Next server and row 3 in the browser. Next.js itself prints each server error with its `digest` in the terminal. So `onRequestError()` writes nothing to the console: a second line would show each server error 2 times. Later it sends the error to an error tracking service, for example `Sentry.captureRequestError` (§5). The `digest` connects the terminal line and the browser log line.
- Code that catches an expected error (row 2) shows the message. It calls `reportError()` only when the developer must know about the error.

### 3.2 Big picture

```mermaid
flowchart LR
  subgraph sources["Where an error starts"]
    S1["Call to the back app"]
    S2["Render of a component"]
    S3["Event handler, timer,<br/>promise with no catch"]
    S4["Server Component,<br/>Server Action"]
  end
  subgraph points["Catch point"]
    P1["API layer"]
    P2["error.tsx, catchError(),<br/>global-error.tsx"]
    P3["window listeners"]
    P4["onRequestError()"]
  end
  R["reportError(error, source)"]
  C["Browser console<br/>or terminal"]
  L["Later: Sentry or<br/>POST /client-errors"]
  S1 --> P1
  S2 --> P2
  S3 --> P3
  S4 --> P4
  P1 --> R
  P2 --> R
  P3 --> R
  R --> C
  R -. "later" .-> L
  P4 -. "later" .-> L
```

It is the same idea as in the back app: each error goes to one function, and one function writes the log. In the back app, they are `toAppError()` and `logError()`. In the front app, `reportError()` turns the error into one shape (§3.3) and writes the log (§4).

Row 6 is the exception. Next.js already logs the errors of the Next server, so `onRequestError()` does not call `reportError()`. It only gets a sender later (the dotted line).

### 3.3 One shape for each error

`reportError()` turns each thrown value into one plain object. Then all log entries look the same, and a later sender sends this object. A sketch:

```ts
// A sketch. The openspec change gives the final shape.
type ClientErrorSource =
  | 'api' // a failed call to the back app (API layer)
  | 'boundary' // error.tsx, catchError() or global-error.tsx
  | 'window.error' // a throw that no code caught
  | 'unhandledrejection' // a promise with no catch
  | 'handled'; // the code caught it and showed a message

interface ClientErrorReport {
  source: ClientErrorSource;
  name: string; // the class name, for example 'TypeError', or 'UnknownError'
  message: string;
  stack?: string;
  path: string; // the page path with no query string
  time: string; // ISO 8601
  digest?: string; // the ID of a Next server error
  api?: { method: string; location: string; status: number; code: string; attempts: number };
}
```

- It is a type of the front app, not of `@repo/shared`. The rule of `openspec/project.md` §3: a type goes to `@repo/shared` only when both apps use it. It moves there when the back app receives it (§5).
- `api` holds fields of the `ApiError` of the API layer (`api-layer-client.md` §4). `status` is 0 when no response came.
- The page path has no query string, as `metadata.path` in the back app. Then a token in the query does not go to the log.

### 3.4 Rules

| Rule                                                                                                                                                                                                                                         | Reason                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Log each error one time. `reportError()` keeps each reported error object in a `WeakSet` and skips an object that is already in it. `logApiError()` of the API layer calls `reportError()` with the source `api` (`api-layer-client.md` §9). | One failed call can reach the API layer log and then an error boundary. Without the set, the console shows the same error 2 times. |
| Do not log an `AbortError`.                                                                                                                                                                                                                  | A cancel is not an error: the customer left the page, or the code stopped an old request.                                          |
| Ignore known noise: `ResizeObserver loop ...`, `Script error.` with no details, a stack from `chrome-extension://` or `moz-extension://`.                                                                                                    | These are not bugs of the app. `Script error.` comes from a script of another origin, and the browser hides its details.           |
| `reportError()` never throws. Its body is in a `try/catch`.                                                                                                                                                                                  | An error in the error code must not hide the first error or start a loop. The back app has the same rule for `toAppError()`.       |
| Do not log secrets or personal data: no tokens, no cookies, no form values.                                                                                                                                                                  | The log can go to a service later (§5). The app keeps HR contacts, which are personal data.                                        |
| A production build keeps `warn` and `error`, and removes `debug` and `info` (§4.1).                                                                                                                                                          | The console of a customer stays clean.                                                                                             |

### 3.5 What "all errors" cannot include

Some errors no front code can catch. Know the limits:

- The JavaScript bundle does not load (a network failure, or an extension blocks it). Then no listener runs.
- The tab uses too much memory, and the browser stops it.
- A script of another origin throws. The browser gives only `Script error.`.
- An error inside a browser extension.

## 4. Logging

### 4.1 One logger

The `logger` comes with change `261201-1413` (`apps/front/src/lib/logger.ts`). It has 4 methods. All front code writes to the console through it. Do not call `console.log` directly.

| Method           | Development | Production | Use                                         |
| ---------------- | ----------- | ---------- | ------------------------------------------- |
| `logger.debug()` | yes         | no         | Details: each retry, the time of a request  |
| `logger.info()`  | yes         | no         | Normal events                               |
| `logger.warn()`  | yes         | yes        | Something went wrong, and the app continues |
| `logger.error()` | yes         | yes        | A failure or a bug                          |

- The check is `process.env.NODE_ENV !== 'production'`. Next.js replaces this value at build time, so the `debug` and `info` lines are not in the production bundle.
- The logger is also the one place where a sender goes later (§5).

### 4.2 Levels

The levels agree with the back app (`backend-error-handling.md` §5) and with the API layer (`api-layer-client.md` §6):

| Error                                                                                    | Level                                                                |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| An error response with a status of 400 to 499                                            | `warn`                                                               |
| An error response with a status of 500 or more, no answer, a timeout                     | `error`                                                              |
| An uncaught error (error boundary, `window.error`, `unhandledrejection`)                 | `error`                                                              |
| An error on the Next server                                                              | `error`, written by Next.js itself. `onRequestError()` adds no line. |
| An expected error that the code caught and showed (`handled`), for example "copy failed" | `warn`                                                               |
| A cancelled request (`AbortError`)                                                       | no log                                                               |

### 4.3 Format

One line to read fast, then the report object to open in the console:

```text
[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)
[window.error] TypeError: Cannot read properties of undefined (reading 'title') on /vacancies
[boundary] Error: <the generic message of Next.js> digest=2853510237 on /vacancies
```

The first line is the format of `logApiError()` (`api-layer-client.md` §6). The other lines use the same order: the source, the class name, the message, the page.

### 4.4 Where the log goes

| Runtime     | Development                                                                    | Production                                                                                |
| ----------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Browser     | The browser console. Next.js also shows its error overlay for uncaught errors. | The browser console of the customer. Nobody reads it (§5).                                |
| Next server | The terminal of `pnpm dev`. Next.js prints each server error there by itself.  | The log of the host: the terminal of `next start`, or the log page of the hosting service |

## 5. Send client errors to the back app

### 5.1 Why teams do it

The console of a customer is on the computer of the customer. With no sender, you learn about a bug only when a customer tells you. A sender gives you each error, how often it happens and on which page.

### 5.2 Options

Prices and limits were checked on 2026-12-01. They change.

| Option                                                  | What you get                                                                                                                                | Work                                                                                                  | Cost                                                                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Console only (now)                                   | The errors on your own computer                                                                                                             | Done with §3 and §4                                                                                   | Free                                                                                                                                                         |
| B. Error tracking service: Sentry, PostHog or GlitchTip | The errors of all browsers and of the Next server, in groups, with readable stacks (source maps), e-mail alerts and a web page to read them | About 1 hour with the setup wizard of the service                                                     | Free plans: Sentry 5,000 errors a month (1 user, 30 days). PostHog 100,000 exceptions a month. GlitchTip 1,000 events a month, or self-hosted (open source). |
| C. Own endpoint `POST /client-errors` in the back app   | The errors in the back log, next to the back errors                                                                                         | 1–2 days for a minimum version. Weeks for groups, source maps, alerts and a page to read the reports. | Free, but it takes your time                                                                                                                                 |
| D. OpenTelemetry to a collector                         | Traces and errors in one standard format                                                                                                    | Much setup and many parts                                                                             | It depends on the service that keeps the data                                                                                                                |

### 5.3 High-level design of option C

If you build your own endpoint, this is its shape:

```mermaid
sequenceDiagram
  participant B as Browser (front app)
  participant Q as Report queue
  participant API as Back app
  participant L as logError()
  B->>Q: reportError(error)
  Q->>Q: skip duplicates, keep at most 10
  Note over Q: send every 10 s, or when the tab is hidden
  Q->>API: POST /client-errors (one batch, keepalive)
  API->>API: check the size, the schema and the rate limit
  API->>L: one log line for each report, source client
  API-->>Q: 204 No Content
```

| Part                 | Rule                                                                                                                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Queue in the browser | Skip a report that is the same as a report of the last minute (the same source, name and message). Send at most 10 reports for one page load.                                                                                                       |
| When to send         | In batches, and when the tab becomes hidden (`visibilitychange`). Use `fetch()` with `keepalive: true` or `navigator.sendBeacon()`. Both finish the request after the tab closes. The limit is 64 KiB. Chrome also has `fetchLater()` for this job. |
| Endpoint             | `POST /client-errors`, with no sign-in. It returns `204`. A DTO validates the body. Limit the size of the body (for example 16 KB) and the number of requests from one IP address (`@nestjs/throttler`).                                            |
| Log                  | The back app writes each report with `logError()` and a new source `client`. The back logger already changes each line break to `\n`, so a fake report cannot make a fake log line.                                                                 |
| No loop              | `reportError()` does not report an error of the sender.                                                                                                                                                                                             |

The hard parts are not the endpoint. They are:

- **Security**: anyone can send data to a public endpoint. Each report is untrusted text: use limits and validation, and never show a report as HTML.
- **Readable stacks**: a production stack points to minified code, for example `a.js:1:20345`. You need source maps to read it, and the source maps must not be public.
- **Storage and search**: the project has no database, and the back log is only in a terminal. You need a place to keep and search the reports.
- **Noise**: extensions, old browsers and bots send many errors that are not yours.

Option B gives these 4 parts on the first day.

### 5.4 Recommendation: not now

Do not send client errors to the back app now. The reasons:

1. The app has no feature and no deploy yet. There are no errors of customers to collect.
2. Today you are the only user. You see the browser console and the terminal.
3. The project has no database to keep the reports.
4. A public endpoint adds security work (limits, validation) before it gives value.

Do this now, because it costs almost nothing: build `reportError()` and `logger` (§3, §4). Then a sender is one more line in one function.

Look at this question again when one of these is true:

- The app runs on a server, and another person uses it. Or you use it on your phone, where you do not see the console.
- You get a bug that you cannot repeat on your computer.

Then start with option B. Sentry has an official Next.js SDK (`@sentry/nextjs`). It uses `instrumentation-client.ts` and `onRequestError()`, and it uploads the source maps. PostHog is a good choice when you also want product analytics. Build option C only to learn how it works, or when the data must stay on your own server.

## 6. Errors that the front app handles

### 6.1 All error types

The column "Catch point" gives the row of §3.1, or the file.

**A. Errors of the back app.** The API layer gets an error response.

| Error                                                                                           | How the code knows it                                                         | Catch point | Log     | The customer sees                                             |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------- | ------- | ------------------------------------------------------------- |
| Business error: `RESOURCE_NOT_FOUND`, `RESOURCE_ALREADY_EXISTS`, `BAD_REQUEST`                  | `success: false`, a status of 400 to 499                                      | 1, then 2   | `warn`  | The message of the back app (§6.2)                            |
| `VALIDATION_FAILED`                                                                             | `details.validation`                                                          | 1, then 2   | `warn`  | The messages next to the form (§6.3)                          |
| `UNAUTHORIZED` (401), `FORBIDDEN` (403)                                                         | The status                                                                    | 1, then 2   | `warn`  | Later, with sign-in: the sign-in page, or a "no access" block |
| `TOO_MANY_REQUESTS` (429)                                                                       | The status. The API layer tries again first.                                  | 1, then 2   | `warn`  | "Too many requests. Try again later."                         |
| A server error: `INTERNAL_SERVER_ERROR`, `EXTERNAL_API_ERROR`, `SERVICE_UNAVAILABLE`, `TIMEOUT` | A status of 500 or more. The API layer tries the retryable codes again first. | 1, then 2   | `error` | The default message and a "Try again" button                  |
| A body that is not an error response, for example the HTML page of a proxy with `502`           | The body is not JSON, or it has no `success` field                            | 1, then 2   | `error` | The text of `HTTP_STATUS_MESSAGES` for the status             |

**B. Network errors.** No response comes back.

| Error                                                   | How the code knows it                                                           | Catch point | Log     | The customer sees                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------- | ------- | --------------------------------------------------------------------------- |
| No internet                                             | `ApiError` with `NETWORK_ERROR` and status 0, and `navigator.onLine` is `false` | 1           | `error` | A banner: "You are offline." (§7)                                           |
| The back app does not answer (stopped, wrong URL, CORS) | `ApiError` with `NETWORK_ERROR` and status 0, and the browser is online         | 1           | `error` | "Cannot reach the server. Try again later." (the message of the `ApiError`) |
| Timeout: no answer in 30 seconds                        | `ApiError` with `TIMEOUT` and status 0                                          | 1           | `error` | "The request took too long. Try again later."                               |
| Cancel                                                  | `AbortError`                                                                    | 1           | no log  | Nothing                                                                     |

`fetch()` throws the same `TypeError` for no internet, a stopped server and a CORS error. Only its text changes between browsers (Chrome: `Failed to fetch`). The API layer turns each of them into `NETWORK_ERROR`. The code cannot tell the 3 cases apart. It can only read `navigator.onLine`. The browser console shows the real reason to the developer.

**C. Bugs in the front code.**

| Error                                                                                         | How the code knows it                                                          | Catch point | Log           | The customer sees                                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------- | ------------- | ---------------------------------------------------------------------------------------------- |
| An error during render                                                                        | A component throws                                                             | 3           | `error`       | The fallback: "Something went wrong." and "Try again"                                          |
| An error in the root layout                                                                   | `layout.tsx` of `src/app/` throws                                              | 4           | `error`       | A minimal full page                                                                            |
| A throw in an event handler or a timer                                                        | No code catches it                                                             | 5           | `error`       | Usually nothing. When the action failed, the handler must catch the error and show it (row 2). |
| A promise with no `catch`                                                                     | No code catches it                                                             | 5           | `error`       | Nothing                                                                                        |
| Hydration mismatch: the HTML of the server is not the same as the first render in the browser | React logs it as a recoverable error and renders the part again in the browser | React       | React logs it | Nothing                                                                                        |

**D. Next.js errors.**

| Error                                                              | How the code knows it                                                                                                             | Catch point     | Log                         | The customer sees                                                      |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------- | --------------------------- | ---------------------------------------------------------------------- |
| An error in a Server Component or a Server Action                  | It throws on the Next server                                                                                                      | 6 and 3         | `error` (Next.js writes it) | The fallback. In production the browser gets only the `digest` (§6.4). |
| `notFound()`                                                       | The code calls it                                                                                                                 | `not-found.tsx` | no log                      | The "not found" page                                                   |
| Old code after a deploy (version skew): a code chunk does not load | A `window.error` with the name `ChunkLoadError` or a text like `Failed to load chunk`. Check the real text when it first happens. | 5               | `warn`                      | "A new version is available." and a "Reload" button                    |

- `notFound()` and `redirect()` work because they throw a special error. A `try/catch` around them catches this error and stops them. Call them outside the `try` block, or use `unstable_rethrow()` in the `catch` block.
- For version skew, set `deploymentId` in `next.config.ts` when the app is deployed (for example to the git commit). Then a navigation that sees a new deployment reloads the page by itself.

**E. Errors of browser APIs.**

| Error                             | How the code knows it                                                   | Catch point | Log    | The customer sees                                   |
| --------------------------------- | ----------------------------------------------------------------------- | ----------- | ------ | --------------------------------------------------- |
| The clipboard is not allowed      | `navigator.clipboard.writeText()` rejects with `NotAllowedError`        | 2           | `warn` | "Cannot copy. Select the text and copy it."         |
| Storage is full or blocked        | `localStorage.setItem()` throws `QuotaExceededError` or `SecurityError` | 2           | `warn` | Usually nothing. The app works with no saved value. |
| Notifications are blocked (later) | `Notification.permission` is `denied`                                   | 2           | no log | A hint how to allow notifications                   |

**F. Noise.** Do not log it and do not show it: `ResizeObserver loop ...`, `Script error.` with no details, errors with a stack from a browser extension, `AbortError` (§3.4).

### 6.2 Which message the customer sees

| Case                                       | Message                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| A status of 400 to 499 with an error code  | The `message` of the error response. The back app writes 4xx messages for the customer (`backend-error-handling.md` §4). |
| A status of 500 or more                    | The `message` of the error response. Outside development, the back app already sends the default message of the code.    |
| A response with no error code (proxy, CDN) | `HTTP_STATUS_MESSAGES[status]` of `@repo/shared`, or a generic text when the status is not in it                         |
| No response                                | The message of the `ApiError` (`NETWORK_ERROR`, `TIMEOUT`), or a text of the front app (§7)                              |
| A bug in the front code                    | A generic text. Never the `message` of a bug: it is for the developer.                                                   |

- Do not show an error code as the main text. Show text that tells the customer what to do. An error code can be a small line for support, for example "Error code: TIMEOUT".
- Keep what the customer typed. A failed save must not clear the form.

### 6.3 A gap: validation messages have no field names

`details.validation` is a list of texts, for example `["name must be a string", "url must be a URL"]`. The front app cannot put each text under its field. When the first form comes, add a new key to `details`, for example `details.fields: { name: ["..."], url: ["..."] }`. `backend-error-handling.md` §3 allows it: "A new key is added when the front app needs it."

### 6.4 Expected errors in Server Components

The API layer runs in Server Components too. When a Server Component throws an API error in production:

- `error.tsx` gets a generic message and a `digest`, not the message of the back app.
- The error loses its class on the way to the browser, so `error instanceof ApiError` is `false`.

So a Server Component handles expected errors itself. It calls `notFound()` for `RESOURCE_NOT_FOUND`, or it renders a message. It throws only bugs. A Server Action returns an expected error as a value, and the Client Component shows it with `useActionState`. This is the rule of the Next.js docs ("model expected errors as return values").

## 7. What the customer sees besides back errors

The column "Pattern" gives the row of §8.1.

| #   | Situation                                | How the front app knows                                                     | What to show                                                                    | Pattern                                       |
| --- | ---------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------- |
| 1   | No internet                              | The `offline` event, `navigator.onLine`, a failed `fetch()`                 | "You are offline. Some data can be old." It goes away after the `online` event. | Banner                                        |
| 2   | The back app does not answer             | A network error while the browser is online                                 | "Cannot reach the server. Try again later." and a "Try again" button            | Error block, or a banner when each call fails |
| 3   | A slow request                           | The request is still open after some seconds (for example 5 s)              | "Still loading…" next to the spinner                                            | Inline                                        |
| 4   | The page crashed                         | `error.tsx`                                                                 | "Something went wrong.", "Try again" and "Go to the home page"                  | Full page or area                             |
| 5   | The app crashed                          | `global-error.tsx`                                                          | The same text, on a minimal page with its own `<html>` and `<body>`             | Full page                                     |
| 6   | The page does not exist                  | `not-found.tsx`                                                             | "This page does not exist." and a link to the home page                         | Full page                                     |
| 7   | A new version of the app                 | A chunk does not load (§6.1 D)                                              | "A new version is available." and a "Reload" button                             | Banner                                        |
| 8   | A form check in the browser              | The checks of the form before the request: a required field, the URL format | The text under the field                                                        | Inline                                        |
| 9   | A browser permission                     | `NotAllowedError`                                                           | "Cannot copy. Select the text and copy it."                                     | Toast                                         |
| 10  | Changes that are not saved               | The form has changes, and the customer leaves the page (`beforeunload`)     | The "Leave site?" dialog of the browser                                         | Dialog                                        |
| 11  | A part of the result (product)           | Later: the back app tells which job site failed                             | "LinkedIn did not answer. The list can be incomplete." above the list           | Banner                                        |
| 12  | A background job failed (product, later) | A scheduled vacancy search fails, and the customer did not click anything   | An item in the notification list, not a toast                                   | Notification list (§8.5)                      |
| 13  | The session ended (later, with sign-in)  | `401`                                                                       | The sign-in page, then back to the same page                                    | Full page                                     |

- Next.js 16 has the hook `useOffline()` behind the flag `experimental.useOffline`. It watches only the requests to the Next server (navigation, prefetch, Server Actions), not the calls to the back app. It cannot see row 2. Use the `online` and `offline` events, and the network errors of the API layer.
- The customer never sees a stack trace or the real message of a bug.

## 8. Notification popups (toasts), later

### 8.1 Choose the right place for a message

| Pattern                | Use it for                                                | It stays until                                   | Example                                       |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------- |
| Inline message         | A problem of one field or of one form                     | The customer fixes it                            | "Enter a URL." under the field                |
| Error block in an area | One part of the page cannot load                          | "Try again" works                                | A vacancy list that did not load              |
| Banner                 | A state of the whole app                                  | The state ends                                   | No internet, a new version                    |
| Toast                  | Short feedback after an action that the customer just did | A timeout (success), or the close button (error) | "Company saved." or "Cannot save. Try again." |
| Dialog                 | Something that must stop the customer                     | The customer answers                             | Changes that are not saved                    |
| Full page              | The page cannot work                                      | The customer goes to another page                | `error.tsx`, `not-found.tsx`                  |

```mermaid
flowchart TD
  S(["An error reaches the UI code"]) --> Q0{"Cancelled request?"}
  Q0 -- "yes" --> A0["show nothing"]
  Q0 -- "no" --> Q1{"Problem of<br/>a form field?"}
  Q1 -- "yes" --> A1["inline message<br/>under the field"]
  Q1 -- "no" --> Q2{"Is the data of the page<br/>or area missing?"}
  Q2 -- "yes" --> A2["error block with<br/>Try again"]
  Q2 -- "no" --> Q3{"State of the whole app?<br/>(offline, new version)"}
  Q3 -- "yes" --> A3["banner until<br/>the state ends"]
  Q3 -- "no" --> Q4{"Did the customer<br/>just start an action?"}
  Q4 -- "yes" --> A4["toast"]
  Q4 -- "no" --> A5["log only"]
  A0 --> E(["Done"])
  A1 --> E
  A2 --> E
  A3 --> E
  A4 --> E
  A5 --> E
```

### 8.2 Accessibility rules for toasts

Toasts are easy to miss: they move, they go away, and a screen reader can skip them. The design system of GitHub (Primer) does not recommend toasts. Use them with these rules:

- Do not use a toast for an error that the customer must fix. Use an inline message.
- An error toast stays until the customer closes it, or it stays for a long time. WCAG 2.2.1 (Timing Adjustable) asks for time limits that the person can change.
- Use `role="status"` for normal messages. Use `role="alert"` only for important errors, because the screen reader stops and reads it at once (WCAG 4.1.3 Status Messages). A good library does this.
- Do not use only color to show an error. Add an icon and text.
- Show the same message one time. 5 failed calls give 1 toast, not 5.
- A success toast is optional. A visible change (the new item in the list) is often enough.

### 8.3 Library

Recommendation: **Sonner**. shadcn/ui uses it as its toast component, it is small, and it has `toast.error()` and `toast.promise()`. Add `<Toaster />` one time in the root layout. Other good options: `react-hot-toast`, or a small component of your own.

### 8.4 How toasts connect to errors

```text
API layer: throws an ApiError (no UI)
  → a component, a hook or React Query catches it
    → getErrorMessage(error) gives the text for the customer (§6.2)
      → toast, inline message or banner (§8.1)
```

- The API layer never shows a toast. It only throws. Then Server Components and tests can use it too.
- `getErrorMessage(error)` is the one function that gives the text of an error (the rules of §6.2). Each pattern uses it.
- A Server Component cannot show a toast: toasts live in the browser. A Server Action returns the error as a value, and the Client Component shows it.
- React Query comes with change `261201-1415`. Its own retry is off, because the API layer retries. The toast change adds: `MutationCache({ onError })` shows a toast for each failed mutation (save, delete). A call can turn it off with `meta`. `QueryCache({ onError })` shows a toast only when the query already has data (a refresh in the background failed). A first load that fails shows an error block, not a toast.

### 8.5 Notifications are a different feature

The product tells the customer about new vacancies. That is a notification list (and later maybe browser push or e-mail). It is not error handling. A toast is short, and it is only for the current action. Keep the 2 features apart. A failed background job can use the notification list (§7 row 12).

## 9. Plan

| Order | Change                                                     | Contents                                                                                                                                            | Size             | When                                |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------- |
| 1     | API layer and React Query (`261201-1412` to `261201-1415`) | Client and unwrap, `logger` and `logApiError()`, retry, React Query                                                                                 | M                | Implemented                         |
| 2     | Error catch points                                         | `reportError()`, listeners in `instrumentation-client.ts`, `error.tsx`, `global-error.tsx`, `not-found.tsx`. It uses the `logger` of `261201-1413`. | S                | After 1                             |
| 3     | Messages for the customer                                  | `getErrorMessage()`, the offline banner, the "server does not answer" block, the new version banner                                                 | S                | With the first page that loads data |
| 4     | Toasts                                                     | Sonner and `<Toaster />`, `MutationCache({ onError })` and `QueryCache({ onError })` (§8.4)                                                         | S                | With the first save action          |
| 5     | Field validation (back and front)                          | `details.fields` in the back app, messages under the fields in the front app                                                                        | S                | With the first form                 |
| 6     | Error tracking service                                     | Sentry (option B), or your own endpoint (option C). `onRequestError()` sends the errors of the Next server.                                         | S for B, M for C | When §5.4 is true                   |

Change 2 connects to the API layer: `logApiError()` then calls `reportError()`, so that each error is logged one time (§3.4).

## 10. Agreement with the API layer

This page uses these decisions of the changes `261201-1412` to `261201-1415` (`api-layer-client.md`). When they change, update this page.

| Topic           | Decision                                                                                                                                               | Change        | Used in          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ---------------- |
| HTTP library    | Native `fetch` with a small wrapper                                                                                                                    | `261201-1412` | §3.1, §6.1       |
| Where it runs   | The browser and Server Components                                                                                                                      | `261201-1412` | §2, §6.4         |
| Error type      | `ApiError` is an `Error` and an `AppError`. `status` is 0 when no response came.                                                                       | `261201-1412` | §3.3, §6.1       |
| New error codes | `NETWORK_ERROR` (status 0, "Cannot reach the server. Try again later.") and `SERVICE_UNAVAILABLE` (503)                                                | `261201-1412` | §6.1             |
| Log             | `logApiError()` writes one entry for each failed call, after the last attempt. 4xx uses `warn`; status 0 and 5xx use `error`. A cancel writes nothing. | `261201-1413` | §3.4, §4.2, §4.3 |
| Logger          | `logger`: `debug` and `info` only outside production, `warn` and `error` always                                                                        | `261201-1413` | §4.1, §9         |
| Retry           | The `retryable` flag of `ERROR_TABLE` decides. `GET`, `PUT` and `DELETE` retry by default; `POST` and `PATCH` only with `retry: true`.                 | `261201-1414` | §6.1             |
| React Query     | Its retry is off, `staleTime` is 60 s. The cache stays in memory, not in `localStorage`, because the app keeps HR contacts.                            | `261201-1415` | §8.4             |
| UI              | The API layer only throws. A later change shows the messages.                                                                                          | `261201-1412` | §8.4             |

## 11. Sources

Next.js 16.4 docs (the same text is in `node_modules/next/dist/docs/`):

- Error handling: https://nextjs.org/docs/app/getting-started/error-handling
- `error.js` and `global-error.js`: https://nextjs.org/docs/app/api-reference/file-conventions/error
- `catchError`: https://nextjs.org/docs/app/api-reference/functions/catchError
- `instrumentation-client.js`: https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client
- `instrumentation.js` (`onRequestError`): https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation
- `unstable_rethrow`: https://nextjs.org/docs/app/api-reference/functions/unstable_rethrow
- `useOffline`: https://nextjs.org/docs/app/api-reference/functions/use-offline
- `deploymentId` (version skew): https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId

React and the browser:

- `createRoot` error options (`onCaughtError`, `onUncaughtError`, `onRecoverableError`): https://react.dev/reference/react-dom/client/createRoot
- `navigator.sendBeacon()`: https://developer.mozilla.org/docs/Web/API/Navigator/sendBeacon
- Send telemetry reliably (`fetchLater()`, `keepalive`): https://developer.chrome.com/docs/modern-web-guidance/guides/performance/full-session-analytics

Error tracking services (prices on 2026-12-01):

- Sentry: https://sentry.io/pricing/
- PostHog error tracking: https://posthog.com/docs/error-tracking/pricing
- GlitchTip: https://www.glitchtip.com/pricing

Messages and toasts:

- Nielsen Norman Group, error message guidelines: https://www.nngroup.com/articles/error-message-guidelines/
- Adrian Roselli, defining toast messages: https://adrianroselli.com/2020/01/defining-toast-messages.html
- GitHub Primer, accessible notifications and messages: https://primer.style/accessibility/toasts/
- shadcn/ui Sonner: https://ui.shadcn.com/docs/components/radix/sonner
- TkDodo, React Query error handling: https://tkdodo.eu/blog/react-query-error-handling
