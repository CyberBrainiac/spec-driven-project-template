# API layer of the front app

This page shows how the front app calls the back app: a call, its result, the retry, the log and React Query. The specs (§10) hold the decisions, the code shapes and the test scenarios.

Status: implemented. The 4 changes `261201-1412` to `261201-1415` are archived. Their requirements are in the specs [`api-client`](../openspec/specs/api-client/spec.md), [`cors`](../openspec/specs/cors/spec.md), [`front-logging`](../openspec/specs/front-logging/spec.md) and [`query-cache`](../openspec/specs/query-cache/spec.md).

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

- A Client Component loads data through React Query (§7). A Server Component calls the API layer directly and gives the data to Client Components as props.
- The API layer gives the `data` of the success response, or throws an `ApiError`. It never shows a message on the screen. The UI code does that.
- The same code runs in the browser and on the Next server.
- The back app allows the calls of the browser with CORS: `configureApp()` allows the origin in `CORS_ORIGIN` (default `http://localhost:3001`).

## 2. Parts

| Part                                                                               | Where                                         | Job                                                                              | Change                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------- |
| `api` (`get`, `post`, `put`, `patch`, `delete`), `request()`                       | `apps/front/src/lib/api/client.ts`            | Sends one call: the attempts, the retries and the log.                           | `261201-1412`                |
| `ApiError`, `apiErrorFromResponse()`, `apiErrorFromFetchError()`                   | `apps/front/src/lib/api/api-error.ts`         | Turns a response or an error of `fetch` into one error type.                     | `261201-1412`                |
| `logApiError()`, `logApiRetry()`                                                   | `apps/front/src/lib/api/api-log.ts`           | Writes one entry for each failed call, and a debug line before each retry.       | `261201-1413`, `261201-1414` |
| `logger`                                                                           | `apps/front/src/lib/logger.ts`                | The one way to write to the console. `debug` and `info` only outside production. | `261201-1413`                |
| `maxRetries()`, `shouldRetry()`, `retryDelay()`                                    | `apps/front/src/lib/api/retry.ts`             | Decide if and when a call tries again.                                           | `261201-1414`                |
| `makeQueryClient()`, `getQueryClient()`                                            | `apps/front/src/lib/query-client.ts`          | The React Query client and its defaults.                                         | `261201-1415`                |
| `Providers`                                                                        | `apps/front/src/app/providers.tsx`            | Gives the query client to all pages.                                             | `261201-1415`                |
| `ERROR_TABLE`, `CODE_BY_STATUS`, `HTTP_STATUS_MESSAGES`, `AppError`, `ApiResponse` | `@repo/shared`                                | The error codes and the shapes that both apps use.                               | back changes, `261201-1412`  |
| `parseRetryAfter()`, `wait()`                                                      | `@repo/shared` (`packages/shared/src/utils/`) | Read `Retry-After` and wait before a retry.                                      | `261201-1414`, `261207-1437` |
| `configureApp()`                                                                   | `apps/back/src/configure-app.ts`              | Turns on CORS in the back app.                                                   | `261201-1412`                |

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

- The URL is `NEXT_PUBLIC_API_URL` (default `http://localhost:3000`), then the path, then the query. The query skips `undefined` and `null`. An array gives repeated keys: `tag=react&tag=node`.
- Each request has `Accept: application/json`. A request with a body also has `Content-Type: application/json`.
- Each attempt has a time limit of 30 seconds (option `timeoutMs`).
- A cancel during a wait also rejects with `AbortError` and no log. The retry rules are in §5.
- In the browser, the end of a call sets the server status of the connection banner: a success or a response sets it reachable, a final `NETWORK_ERROR` sets it unreachable (change `261203-1044`, `frontend-error-handling.md` §5.3).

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

- "no" at `success: false?` means that the body is not an API response: it is not JSON, or it has no `success` field. For example, the page of a proxy.
- A status that is not in `CODE_BY_STATUS` gets `BAD_REQUEST` for 400–499, and `INTERNAL_SERVER_ERROR` for each other status. So a `200` with an HTML page gets `INTERNAL_SERVER_ERROR`.
- An unknown `metadata.errorCode` also falls back to `CODE_BY_STATUS`, as in the back app.
- When `fetch` throws, there is no response and the status is 0. A timeout gives `TIMEOUT`. Each other error gives `NETWORK_ERROR`: no internet, a stopped back app or a CORS block. A cancel by the caller rejects with the `AbortError` of the signal, not with an `ApiError`.

## 4. `ApiError`

```mermaid
classDiagram
  class Error {
    name: string
    message: string
    stack?: string
    cause?: unknown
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

`status` is the HTTP status of the response, or 0 when no response came. `location` is the path with no query string. `retryAfterMs` comes with change `261201-1414`.

| What happened                                     | `code`                  | `status` | `message`                                                          | Retry |
| ------------------------------------------------- | ----------------------- | -------- | ------------------------------------------------------------------ | ----- |
| `404` error response `RESOURCE_NOT_FOUND`         | `RESOURCE_NOT_FOUND`    | 404      | `Vacancy 42 not found` (the back message)                          | no    |
| `400` error response `VALIDATION_FAILED`          | `VALIDATION_FAILED`     | 400      | `The request data is not valid.`, the list in `details.validation` | no    |
| `429` error response `TOO_MANY_REQUESTS`          | `TOO_MANY_REQUESTS`     | 429      | the back message                                                   | yes   |
| `500` error response                              | `INTERNAL_SERVER_ERROR` | 500      | `Sorry, something bad happened. Try again.`                        | no    |
| `502` HTML page of a proxy                        | `EXTERNAL_API_ERROR`    | 502      | `An external service failed. Try again later.`                     | yes   |
| `503` text `Service Unavailable`                  | `SERVICE_UNAVAILABLE`   | 503      | `The service is not available. Try again later.`                   | yes   |
| `405` text `Method Not Allowed` (no code for 405) | `BAD_REQUEST`           | 405      | `The request is not valid.`                                        | no    |
| `200` with an HTML page                           | `INTERNAL_SERVER_ERROR` | 200      | `Sorry, something bad happened. Try again.`                        | no    |
| `fetch` throws `TypeError: Failed to fetch`       | `NETWORK_ERROR`         | 0        | `Cannot reach the server. Try again later.`                        | yes   |
| No answer in 30 seconds                           | `TIMEOUT`               | 0        | `The request took too long. Try again later.`                      | yes   |

- In development, the back app sends `metadata.debug`. The API layer puts it into `cause`, so the log shows the stack of the back app.
- `NETWORK_ERROR` and `SERVICE_UNAVAILABLE` are new codes of `ERROR_TABLE` (change `261201-1412`). Only the front app makes `NETWORK_ERROR`.

## 5. Retry

The API layer tries again when the code is retryable in `ERROR_TABLE` and the method allows a retry. The retryable codes are `NETWORK_ERROR`, `TIMEOUT`, `TOO_MANY_REQUESTS`, `EXTERNAL_API_ERROR` and `SERVICE_UNAVAILABLE`.

| Method                 | Retries with no option | Why                                                             |
| ---------------------- | ---------------------- | --------------------------------------------------------------- |
| `GET`, `PUT`, `DELETE` | 3                      | A repeat gives the same result.                                 |
| `POST`, `PATCH`        | 0                      | A repeat can make a duplicate, for example two saved companies. |

The option `retry` changes it: `false` gives no retry, `true` gives 3 retries, and a number gives that count.

- With no `Retry-After`, the waits are about 1 s, 2 s and 4 s, plus a random part of up to 25 %. Then many open tabs do not try at the same moment.
- A valid `Retry-After` (seconds or an HTTP date) sets the wait. In the browser, the API layer waits for any time. On the server, a `Retry-After` of more than 10 seconds stops the retries, because the page cannot render during the wait.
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

The levels are the same as in the back app (`backend-error-handling.md` §5). Each entry is one line, and a plain object to open in the console:

```text
[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)
[api] GET /vacancies → 503 SERVICE_UNAVAILABLE "The service is not available. Try again later." (4 attempts, 7000 ms)
[api] POST /companies → NETWORK_ERROR "Cannot reach the server. Try again later." (1 attempt, 3 ms)
```

- The object has `code`, `status`, `message`, `details`, `method`, `location`, `attempts`, `durationMs`, `timestamp`, `requestId` and `cause`. `requestId` is `metadata.requestId` of the error response: the back log line has the same ID (change `261208-1521`).
- The entry has no query string, no headers and no request body. A token or an HR contact must not go to the log.
- After the entry, `logApiError()` marks the error as reported. A query or an error boundary that gets the same error writes no second entry (`frontend-error-handling.md` §4).
- In development, each retry also writes a debug line: `[api] GET /vacancies → 503 SERVICE_UNAVAILABLE, retry 1 of 3 in 1000 ms`.
- All front code writes to the console through `logger`. `logger.debug()` and `logger.info()` write nothing in production.

## 7. React Query

Client Components load and change data with `useQuery()` and `useMutation()`. Server Components do not use React Query. `getQueryClient()` gives a new client for each server render and one shared client in the browser. `Providers` in `src/app/layout.tsx` gives it to all pages.

| Setting                         | Value                                    | Why                                                                                                                       |
| ------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `retry` (queries and mutations) | `false`                                  | The API layer retries. Two retry layers give up to 16 requests.                                                           |
| `staleTime`                     | 60 seconds                               | No new request on each mount of a component.                                                                              |
| `signal`                        | each `queryFn` gives it to the API layer | React Query cancels the request when no component uses the query. The API layer then stops its retries and writes no log. |
| Saved cache                     | none, the cache stays in memory          | The cache holds the contacts of employers and HR. Each script of the page can read `localStorage`.                        |
| Devtools                        | development only                         | `ReactQueryDevtools` shows the cache.                                                                                     |

The other settings keep the React Query defaults.

- A query key starts with the feature name, then the parameters: `['vacancies', { page: 2 }]`. Then `invalidateQueries({ queryKey: ['vacancies'] })` refreshes all vacancy queries.
- The `error` of a query has the type `Error`. Check `error instanceof ApiError` before you read `code` or `details`.

## 8. Examples

A Server Component. "Not found" becomes the 404 page, and each other error goes to `error.tsx`:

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

A `POST` that is safe to repeat turns the retry on: `api.post('/vacancies/search', filter, { retry: true })`.

## 9. Not built yet

| Item                     | Rule                                                                                            | Built by                          |
| ------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------- |
| File upload and download | `FormData` body and `Blob` result, with the same errors and the same log.                       | The first feature that needs it   |
| Sign-in token            | A header or a hook list in `request()`. `queryClient.clear()` on log out.                       | The sign-in change                |
| Saved cache              | Only queries with `meta: { persist: true }`, a version key, clear on log out and `401`.         | A change after the sign-in change |
| Server prefetch          | `prefetchQuery()` and `HydrationBoundary`.                                                      | The first page that needs it      |
| Toasts                   | `MutationCache({ onError })` shows a toast for a failed save (`frontend-error-handling.md` §7). | The toast change                  |
| Feature files            | `src/lib/api/<feature>.ts` with typed functions and a `queryKeys` object.                       | The first feature change          |

## 10. Specs

| Order | Change                                                                                                          | Contents                                                                                           |
| ----- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1     | [`261201-1412`](../openspec/changes/archive/261201-1412-api-client/proposal.md) API client                      | `api`, `ApiError`, the unwrap of the success and the error response, timeout, cancel, CORS, Vitest |
| 2     | [`261201-1413`](../openspec/changes/archive/261201-1413-api-error-log/proposal.md) Console log of a failed call | `logger`, `logApiError()`                                                                          |
| 3     | [`261201-1414`](../openspec/changes/archive/261201-1414-api-retry/proposal.md) Retry of a failed call           | The retry rules, `Retry-After`                                                                     |
| 4     | [`261201-1415`](../openspec/changes/archive/261201-1415-react-query/proposal.md) React Query                    | `getQueryClient()`, `Providers`, the defaults                                                      |
