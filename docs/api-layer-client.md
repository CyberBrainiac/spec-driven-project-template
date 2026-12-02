# API layer of the front app

This page explains how the front app talks to the back app. It tells how a call goes, what it gives back and when it tries again. It also tells what the console shows and how React Query keeps the data. The specs (§10) hold the decisions, the code shapes and the test scenarios.

Status: specified. The 4 changes `261201-1412` to `261201-1415` are `Draft`.

**API layer** is the code in `apps/front/src/lib/api/`. A **call** is one use of `api.get()`, `api.post()`, `api.put()`, `api.patch()` or `api.delete()`. An **attempt** is one send of the request with `fetch`. The glossary is in `openspec/README.md` §10. The error side of the back app is in [`backend-error-handling.md`](backend-error-handling.md).

## 1. Big picture

```mermaid
flowchart LR
  subgraph front["Front app"]
    CC["Client Component"]
    RQ["React Query<br/>(cache in memory)"]
    SC["Server Component"]
    API["API layer<br/>api.get() … api.delete()"]
    LOG["logger<br/>(console)"]
  end
  BACK["Back app"]

  CC -- "useQuery, useMutation" --> RQ
  RQ -- "queryFn with signal" --> API
  SC -- "await api.get()" --> API
  API -- "fetch" --> BACK
  BACK -- "success response<br/>or error response" --> API
  API -- "one entry for<br/>each failed call" --> LOG
```

- A **Client Component** uses React Query. React Query calls the API layer and keeps the result in its cache (§7).
- A **Server Component** calls the API layer directly and gives the data to Client Components as props.
- The API layer gives back the `data` of the success response, or throws an `ApiError`. It never shows a message on the screen. The UI code does that.
- The same code runs in the browser and on the Next server. In the browser, the log goes to the browser console. On the server, it goes to the terminal of `pnpm dev` or `next start`.
- The browser calls the back app on another origin (`:3001` calls `:3000`). The back app allows it with CORS: `configureApp()` allows the origin in `CORS_ORIGIN` (default `http://localhost:3001`).

## 2. Parts

| Part                                                                               | Where                                 | Job                                                                              | Change                      |
| ---------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------- | --------------------------- |
| `api` (`get`, `post`, `put`, `patch`, `delete`), `request()`                       | `apps/front/src/lib/api/client.ts`    | Sends one call: the attempts, the retries and the log.                           | `261201-1412`               |
| `ApiError`, `apiErrorFromResponse()`, `apiErrorFromFetchError()`                   | `apps/front/src/lib/api/api-error.ts` | Turns a response or an error of `fetch` into one error type.                     | `261201-1412`               |
| `logApiError()`                                                                    | `apps/front/src/lib/api/api-log.ts`   | Writes one entry for each failed call.                                           | `261201-1413`               |
| `logger`                                                                           | `apps/front/src/lib/logger.ts`        | The one way to write to the console. `debug` and `info` only outside production. | `261201-1413`               |
| `maxRetries()`, `shouldRetry()`, `retryDelay()`, `parseRetryAfter()`, `wait()`     | `apps/front/src/lib/api/retry.ts`     | Decide if and when a call tries again.                                           | `261201-1414`               |
| `makeQueryClient()`, `getQueryClient()`                                            | `apps/front/src/lib/query-client.ts`  | The React Query client and its defaults.                                         | `261201-1415`               |
| `Providers`                                                                        | `apps/front/src/app/providers.tsx`    | Gives the query client to all pages.                                             | `261201-1415`               |
| `ERROR_TABLE`, `CODE_BY_STATUS`, `HTTP_STATUS_MESSAGES`, `AppError`, `ApiResponse` | `@repo/shared`                        | The error codes and the shapes that both apps use.                               | back changes, `261201-1412` |
| `configureApp()`                                                                   | `apps/back/src/configure-app.ts`      | Turns on CORS in the back app.                                                   | `261201-1412`               |

## 3. One call

### 3.1 The steps of a call

```mermaid
flowchart TD
  S(["api.get(path, options)"]) --> A["build the URL,<br/>the headers and the body"]
  A --> B[["send one attempt (§3.2)"]]
  B --> C{"success?"}
  C -- "yes" --> D(["return data"])
  C -- "no" --> E{"cancel by the caller?"}
  E -- "yes" --> F(["reject with AbortError<br/>no log"])
  E -- "no" --> G{"no retry left, or<br/>not a retryable error?"}
  G -- "yes" --> L["logApiError()"]
  L --> R(["reject with ApiError"])
  G -- "no" --> H["wait: Retry-After,<br/>or about 1 s, 2 s, 4 s"]
  H --> B
```

- The URL is `NEXT_PUBLIC_API_URL` (default `http://localhost:3000`), then the path, then the query. The query skips `undefined` and `null`, and an array gives repeated keys: `tag=react&tag=node`.
- Each request has `Accept: application/json`. A request with a body also has `Content-Type: application/json`.
- Each attempt has a time limit of 30 seconds (option `timeoutMs`).
- A cancel during a wait also stops the call with `AbortError` and no log.
- The retry rules are in §5.

### 3.2 From a response to data or an `ApiError`

```mermaid
flowchart TD
  S(["the response of fetch"]) --> Q1{"status is 204?"}
  Q1 -- "yes" --> R1(["return null"])
  Q1 -- "no" --> Q2{"2xx and<br/>success: true?"}
  Q2 -- "yes" --> R2(["return body.data"])
  Q2 -- "no" --> Q3{"success: false?"}
  Q3 -- "yes" --> R3["code from metadata.errorCode,<br/>message = body.message"]
  Q3 -- "no" --> R5["code from CODE_BY_STATUS,<br/>message from HTTP_STATUS_MESSAGES"]
  R3 --> E(["throw ApiError<br/>retryable from ERROR_TABLE"])
  R5 --> E
```

- `success: false` is the error response of the back app (`backend-error-handling.md` §4). An unknown `metadata.errorCode` falls back to `CODE_BY_STATUS`, as in the back app.
- "no" at `success: false?` means that the body is not an API response: it is not JSON, or it has no `success` field. It comes from a wrong URL or from a proxy.
- Such a response gets the code of its status from `CODE_BY_STATUS`. A status that is not in it gets `BAD_REQUEST` for 400–499, and `INTERNAL_SERVER_ERROR` for each other status. So a `200` with an HTML page gets `INTERNAL_SERVER_ERROR`, with no special rule.
- When `fetch` itself throws, there is no response:

| `fetch` throws because                               | The call rejects with                                    |
| ---------------------------------------------------- | -------------------------------------------------------- |
| The caller aborted the signal (a cancel)             | The `AbortError` of the signal. It is not an `ApiError`. |
| The time limit of the attempt ended                  | `ApiError` with `TIMEOUT` and the status 0               |
| No internet, the back app is stopped, or CORS blocks | `ApiError` with `NETWORK_ERROR` and the status 0         |

The browser gives the same `TypeError` for no internet, a stopped server and a CORS block. The code cannot tell them apart. The browser console shows the real reason to the developer.

## 4. `ApiError`

```mermaid
classDiagram
  class Error {
    name: string
    message: string
    stack?: string
  }
  class AppError {
    <<interface>>
    code: ErrorCode
    status: number
    message: string
    details?: ErrorDetails
    retryable: boolean
    source: ErrorSource
    type: string
    timestamp: string
    location?: string
    stack?: string
    cause?: ErrorCause
    inner?: AppError[]
  }
  class ApiError {
    name: 'ApiError'
    code: ErrorCode
    status: number
    details?: ErrorDetails
    retryable: boolean
    source: 'http'
    type: 'ApiError'
    timestamp: string
    location: string
    cause?: ErrorCause
    method: HttpMethod
    retryAfterMs?: number
  }
  Error <|-- ApiError
  AppError <|.. ApiError
```

How to read the diagram:

- Each box is one type: the name, then the fields as `name: type`. `?` marks a field that can be absent. `<<interface>>` marks a TypeScript `interface`: a shape with no code.
- The hollow triangle points to the parent type.
- Solid line: `ApiError extends Error`. `ApiError` gets `message` and `stack` from `Error`, and it sets `name` to `'ApiError'`.
- Dashed line: `ApiError implements AppError`. `ApiError` declares each field of `AppError`, except `message` and `stack`, which already come from `Error`. It does not use the optional `inner`.
- The last 2 fields of `ApiError`, `method` and `retryAfterMs`, are not in `AppError`. `retryAfterMs` comes with change `261201-1414`.

`ApiError` is an `Error` (it has a stack, and `instanceof ApiError` works) and an `AppError` of `@repo/shared`. `status` is the HTTP status of the response, or 0 when no response came. `location` is the path with no query string.

What the API layer gives:

| What happened                                     | `code`                    | `status` | `message`                                                          | Retry |
| ------------------------------------------------- | ------------------------- | -------- | ------------------------------------------------------------------ | ----- |
| `200` with `{ success: true, data }`              | – (the call gives `data`) | –        | –                                                                  | –     |
| `404` error response `RESOURCE_NOT_FOUND`         | `RESOURCE_NOT_FOUND`      | 404      | `Vacancy 42 not found` (the back message)                          | no    |
| `400` error response `VALIDATION_FAILED`          | `VALIDATION_FAILED`       | 400      | `The request data is not valid.`, the list in `details.validation` | no    |
| `429` error response `TOO_MANY_REQUESTS`          | `TOO_MANY_REQUESTS`       | 429      | the back message                                                   | yes   |
| `500` error response                              | `INTERNAL_SERVER_ERROR`   | 500      | `Sorry, something bad happened. Try again.`                        | no    |
| `502` HTML page of a proxy                        | `EXTERNAL_API_ERROR`      | 502      | `An external service failed. Try again later.`                     | yes   |
| `503` text `Service Unavailable`                  | `SERVICE_UNAVAILABLE`     | 503      | `The service is not available. Try again later.`                   | yes   |
| `405` text `Method Not Allowed` (no code for 405) | `BAD_REQUEST`             | 405      | `The request is not valid.`                                        | no    |
| `200` with an HTML page                           | `INTERNAL_SERVER_ERROR`   | 200      | `Sorry, something bad happened. Try again.`                        | no    |
| `fetch` throws `TypeError: Failed to fetch`       | `NETWORK_ERROR`           | 0        | `Cannot reach the server. Try again later.`                        | yes   |
| No answer in 30 seconds                           | `TIMEOUT`                 | 0        | `The request took too long. Try again later.`                      | yes   |

- In development, the back app sends `metadata.debug`. The API layer puts it into `cause`, so the log shows the stack of the back app.
- `NETWORK_ERROR` and `SERVICE_UNAVAILABLE` are new codes of `ERROR_TABLE` (change `261201-1412`). Only the front app makes `NETWORK_ERROR`.

## 5. Retry

The API layer tries again only when two things are true: the error is retryable, and the method allows a retry.

| Error code            | Status   | Retryable | Why                                                        |
| --------------------- | -------- | --------- | ---------------------------------------------------------- |
| `NETWORK_ERROR`       | 0        | yes       | A short network break, or the back app restarts.           |
| `TIMEOUT`             | 0, 504   | yes       | The server was slow one time.                              |
| `TOO_MANY_REQUESTS`   | 429      | yes       | The limit opens again after some time.                     |
| `EXTERNAL_API_ERROR`  | 502      | yes       | Another site failed one time.                              |
| `SERVICE_UNAVAILABLE` | 503      | yes       | The server is busy or restarts.                            |
| Each other code       | 4xx, 500 | no        | A 4xx does not change on a repeat. A 500 is usually a bug. |

The flag comes from `ERROR_TABLE`, so one table controls the retry in both apps.

| Method                 | Retries with no option | Why                                                             |
| ---------------------- | ---------------------- | --------------------------------------------------------------- |
| `GET`, `PUT`, `DELETE` | 3                      | A repeat gives the same result.                                 |
| `POST`, `PATCH`        | 0                      | A repeat can make a duplicate, for example two saved companies. |

The option `retry` changes it: `retry: false` gives no retry, `retry: true` gives 3 retries, and a number gives that count.

**How long the API layer waits:**

- With no `Retry-After`: about 1 s, 2 s and 4 s, with a random part of up to 25 %. The random part stops many open tabs from trying at the same moment.
- With a valid `Retry-After` (seconds or an HTTP date): the time of the header. In the browser, the API layer waits for any time. A cancel stops the wait, for example when the person leaves the page.
- On the server, a `Retry-After` of more than 10 seconds stops the retries, because the page cannot render during the wait.
- A wait counts as one retry. The time limit of 30 seconds is for each attempt, not for the wait.

```mermaid
sequenceDiagram
  participant C as Client Component
  participant A as API layer
  participant B as Back app
  C->>A: api.get('/vacancies', { signal })
  A->>B: GET /vacancies (attempt 1)
  B-->>A: 503, Retry-After: 5
  Note over A: debug: retry 1 of 3 in 5000 ms
  A->>A: wait 5 s
  A->>B: GET /vacancies (attempt 2)
  B-->>A: 200 { success: true, data }
  A-->>C: data
```

## 6. Log

The API layer writes one entry for each failed call, after the last attempt. A success and a cancel write nothing.

| Error                                  | Level   |
| -------------------------------------- | ------- |
| Status 400 to 499                      | `warn`  |
| Status 0 (no response), 5xx, wrong 2xx | `error` |
| A cancel (`AbortError`)                | no log  |

The levels are the same as in the back app (`backend-error-handling.md` §5). Each entry is one line to read fast, and a plain object to open in the console:

```text
[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)
[api] GET /vacancies → 503 SERVICE_UNAVAILABLE "The service is not available. Try again later." (4 attempts, 7000 ms)
[api] POST /companies → NETWORK_ERROR "Cannot reach the server. Try again later." (1 attempt, 3 ms)
```

- The object has `code`, `status`, `message`, `details`, `method`, `location`, `attempts`, `durationMs`, `timestamp` and `cause`.
- The entry has no query string, no headers and no request body. A token or an HR contact must not go to the log.
- In development, each retry also writes a debug line: `[api] GET /vacancies → 503 SERVICE_UNAVAILABLE, retry 1 of 3 in 1000 ms`.
- All front code writes to the console through `logger`. `logger.debug()` and `logger.info()` write nothing in production.

## 7. React Query

### 7.1 How React Query works

React Query is a cache for the data of the back app, in the memory of the browser. Each query has a key and a function that loads the data:

```tsx
const { data, error, isPending } = useQuery({
  queryKey: ['vacancies', { page }],
  queryFn: ({ signal }) => api.get<Vacancy[]>('/vacancies', { query: { page }, signal }),
});
```

- The first component with a key runs `queryFn` and saves the result under the key. A second component with the same key gets the same data, with no second request.
- `staleTime` (60 seconds here) is how long the data is fresh. While the data is fresh, there is no new request. After that, React Query shows the old data at once and loads new data in the background. This happens on mount, on window focus and when the network comes back.
- `gcTime` (5 minutes): when no component uses a key, its data stays in memory for 5 minutes, then React Query deletes it.
- `useMutation` sends a `POST`, `PUT`, `PATCH` or `DELETE`. After a success, `queryClient.invalidateQueries({ queryKey: ['vacancies'] })` marks the old data, and React Query loads it again.
- `signal`: when the component unmounts before the answer, React Query cancels the request. The API layer then stops its retries and writes no log.

```mermaid
sequenceDiagram
  participant L as VacancyList
  participant N as VacancyCount
  participant Q as React Query cache
  participant A as API layer
  L->>Q: useQuery(['vacancies'])
  Q->>A: queryFn({ signal })
  N->>Q: useQuery(['vacancies'])
  Note over Q: same key: no second request
  A-->>Q: data
  Q-->>L: data
  Q-->>N: data
  Note over Q: 60 s later the data is stale
  L->>Q: mount again
  Q-->>L: cached data at once
  Q->>A: queryFn (refresh in the background)
  A-->>Q: new data
  Q-->>L: new data
```

### 7.2 Settings

| Setting                | Value       | Why                                                                                     |
| ---------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `retry` (queries)      | `false`     | The API layer retries. Two retry layers give up to 4 × 4 = 16 requests.                 |
| `retry` (mutations)    | `false`     | The same reason.                                                                        |
| `staleTime`            | 60 seconds  | The React Query default is 0, which sends a new request on each mount.                  |
| `gcTime`               | 5 minutes   | The React Query default.                                                                |
| `refetchOnWindowFocus` | `true`      | The React Query default. The data is fresh again when the person comes back to the tab. |
| Saved cache            | none        | The cache stays in memory only (§7.4).                                                  |
| Devtools               | development | `ReactQueryDevtools` shows the cache. A production build does not have it.              |

### 7.3 Which component uses what

| Component        | Loads data with               | Example use                                                 |
| ---------------- | ----------------------------- | ----------------------------------------------------------- |
| Server Component | `await api.get()`             | The first view of a page: a vacancy, the list on page 1     |
| Client Component | `useQuery()`, `useMutation()` | A filter that changes, a save button, a list that refreshes |

A query key starts with the feature name, then the parameters: `['vacancies', { page: 2 }]`. Then `invalidateQueries({ queryKey: ['vacancies'] })` refreshes all vacancy queries.

### 7.4 Why the cache is not saved in `localStorage`

A saved cache makes a reload faster, but this app keeps sensitive data: the contacts of employers and HR.

- `localStorage` is plain text on the disk, and each script of the page can read it. One XSS bug or one bad npm package can read all of it.
- A session ends in many ways: log out, an expired token, a log out in another tab, a `401`. Each one must clear the cache, or the next person on the same computer sees the old data.
- Saved data keeps the old shape after a release, so it needs a version key.

A saved cache can come after the sign-in change, only for queries marked `meta: { persist: true }`.

## 8. Examples

A Server Component. An expected error (not found) becomes a page, and each other error goes to `error.tsx`:

```tsx
// src/app/vacancies/[id]/page.tsx
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

export default async function VacancyPage({ params }: PageProps<'/vacancies/[id]'>) {
  const { id } = await params;
  const vacancy = await api.get<Vacancy>(`/vacancies/${id}`).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === 'RESOURCE_NOT_FOUND') notFound();
    throw error;
  });
  return <h1>{vacancy.title}</h1>;
}
```

With Cache Components (`cacheComponents: true`), a page that loads data for each request needs a `<Suspense>` boundary or a `loading.tsx` (Next.js docs, "Caching").

A Client Component with a query:

```tsx
'use client';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';

export function VacancyList({ page }: { page: number }) {
  const { data, error, isPending } = useQuery({
    queryKey: ['vacancies', { page }],
    queryFn: ({ signal }) => api.get<Vacancy[]>('/vacancies', { query: { page }, signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <p>{error instanceof ApiError ? error.message : 'Sorry, something bad happened.'}</p>;
  return <ul>{data.map((v) => <li key={v.id}>{v.title}</li>)}</ul>;
}
```

A mutation that refreshes a list, with the validation messages of the back app:

```tsx
'use client';
const queryClient = useQueryClient();
const saveCompany = useMutation({
  mutationFn: (company: NewCompany) => api.post<Company>('/companies', company),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['companies'] }),
});

// In the form:
const messages =
  saveCompany.error instanceof ApiError ? (saveCompany.error.details?.validation ?? []) : [];
```

A `POST` that is safe to repeat turns the retry on: `api.post('/vacancies/search', filter, { retry: true })`.

## 9. Not built yet

| Item                     | Rule                                                                                               | Built by                             |
| ------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------ |
| File upload and download | `FormData` body and `Blob` result, with the same errors and the same log.                          | The first feature that needs it      |
| Sign-in token            | A header or a hook list in `request()`. `queryClient.clear()` on log out.                          | The sign-in change                   |
| Saved cache              | Only queries with `meta: { persist: true }`, a version key, clear on log out and `401`.            | A change after the sign-in change    |
| Server prefetch          | `prefetchQuery()` and `HydrationBoundary` (Next.js docs, TanStack Query guide).                    | The first page that needs it         |
| `reportError()`          | `logApiError()` calls it, so that each error is logged one time (`frontend-error-research.md` §3). | The change of the error catch points |
| Toasts                   | `MutationCache({ onError })` shows a toast for a failed save (`frontend-error-research.md` §8).    | The toast change                     |
| Feature files            | `src/lib/api/<feature>.ts` with typed functions and a `queryKeys` object.                          | The first feature change             |

## 10. Specs

| Order | Change                                                                                                  | Contents                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1     | [`261201-1412`](../openspec/changes/261201-1412-api-client/proposal.md) API client                      | `api`, `ApiError`, the unwrap of the success and the error response, timeout, cancel, CORS, Vitest |
| 2     | [`261201-1413`](../openspec/changes/261201-1413-api-error-log/proposal.md) Console log of a failed call | `logger`, `logApiError()`                                                                          |
| 3     | [`261201-1414`](../openspec/changes/261201-1414-api-retry/proposal.md) Retry of a failed call           | The retry rules, `Retry-After`                                                                     |
| 4     | [`261201-1415`](../openspec/changes/261201-1415-react-query/proposal.md) React Query                    | `getQueryClient()`, `Providers`, the defaults                                                      |
