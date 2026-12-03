# Design — 261201-1414 Retry of a failed API call

The overview and the diagrams are in [`docs/api-layer-client.md`](../../../../docs/api-layer-client.md) §5. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                       | Reason                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AR1 | The API layer retries an `ApiError` with `retryable: true`. The flag comes from `ERROR_TABLE`. Today these codes are retryable: `NETWORK_ERROR`, `TIMEOUT`, `TOO_MANY_REQUESTS`, `EXTERNAL_API_ERROR` and `SERVICE_UNAVAILABLE`. A cancel, a 4xx other than 429, and a 500 are not retried.                                                    | One table controls the retry in both apps. The back jobs use the same flag (`docs/backend-error-handling.md` §9). A 4xx does not change on a repeat. A 500 is usually a bug.                                      |
| AR2 | The option `retry` of a call: `false` gives no retry. `true` gives the default count. A whole number of 0 or more is the maximum count of retries. With no option, `GET`, `PUT` and `DELETE` get the default count, and `POST` and `PATCH` get no retry.                                                                                       | A repeat of `GET`, `PUT` or `DELETE` gives the same result (idempotent). A repeated `POST` can make a duplicate, for example two saved companies. The code of a `POST` that is safe to repeat turns the retry on. |
| AR3 | The default count is 3 retries: 4 attempts in total.                                                                                                                                                                                                                                                                                           | The waits of 3 retries are about 7 seconds. That is enough for a short network break or a restart of the back app.                                                                                                |
| AR4 | With no valid `Retry-After`, the wait before retry `n` is `1000 × 2^(n − 1) × (1 + 0.25 × Math.random())` ms. This gives 1–1.25 s, 2–2.5 s and 4–5 s.                                                                                                                                                                                          | Each wait is longer, so the server gets time to recover (exponential backoff). The random part spreads the retries of many open tabs (jitter). A test can set `Math.random()` to 0.                               |
| AR5 | A valid `Retry-After` of the error response gives the wait of that retry. The value is a number of seconds, or an HTTP date. A date in the past gives 0. Each other value is not valid, and the API layer uses the wait of AR4. In the browser, the API layer waits for any time.                                                              | The server knows when it is ready again. In the browser, a cancel stops a long wait (React Query cancels a query that no component uses, change `261201-1415`).                                                   |
| AR6 | On the server (`typeof window === 'undefined'`), a `Retry-After` of more than 10 000 ms stops the retries. The call rejects at once with the `ApiError`.                                                                                                                                                                                       | A Server Component cannot render the page during the wait. Server Components and the Node part of Next.js have no `window`.                                                                                       |
| AR7 | A wait counts as one retry. The timeout of change `261201-1412` is for each attempt, and a wait is not part of it. A cancel during a wait stops the wait at once and rejects with `signal.reason`. The API layer writes no log for it.                                                                                                         | The limit of 3 retries holds for each server answer. After a cancel, nobody reads the result.                                                                                                                     |
| AR8 | `logApiError()` runs one time, after the last attempt. `attempts` is the number of attempts. `durationMs` is the time from the start of the first attempt, with the waits. Before each retry, `logger.debug()` writes `[api] <method> <location> → <status> <code>, retry <n> of <max> in <ms> ms`. With the status 0, the line has no status. | One failed call gives one entry (change `261201-1413`). The debug lines show the retries in development only.                                                                                                     |
| AR9 | `ApiError` gets `retryAfterMs`: the wait of a valid `Retry-After` of the response, in ms. It is absent when the response has no valid `Retry-After`. `retry.ts` holds `maxRetries()`, `shouldRetry()`, `retryDelay()`, `parseRetryAfter()` and `wait()`.                                                                                       | The UI can show "Try again in 30 seconds" for a `429`. Small pure functions are easy to test.                                                                                                                     |

## 2. Shapes

```ts
// apps/front/src/lib/api/client.ts (added)
export interface RequestOptions {
  // ... the options of change 261201-1412
  /** false: no retry. true: 3 retries. A number: the maximum count. Default: 3 for GET, PUT, DELETE; 0 for POST, PATCH. */
  retry?: boolean | number;
}
```

```ts
// apps/front/src/lib/api/retry.ts
export const DEFAULT_RETRIES = 3;
export const SERVER_MAX_RETRY_AFTER_MS = 10_000;

/** The maximum count of retries of a call (AR2, AR3). */
export function maxRetries(method: HttpMethod, retry: boolean | number | undefined): number;

/** True when the error is retryable and the wait is allowed on this side (AR1, AR6). */
export function shouldRetry(error: ApiError): boolean;

/** The wait before retry n, in ms (AR4, AR5). */
export function retryDelay(retryNumber: number, error: ApiError): number;

/** Seconds or an HTTP date to ms. `undefined` for a value that is not valid (AR5). */
export function parseRetryAfter(value: string | null, now: number): number | undefined;

/** Resolves after ms. Rejects with signal.reason when the signal is aborted (AR7). */
export function wait(ms: number, signal?: AbortSignal): Promise<void>;
```

The loop in `request()`:

```ts
const startedAt = Date.now();
const max = maxRetries(method, options.retry);
for (let attempt = 1; ; attempt++) {
  try {
    return await sendAttempt(...); // the steps of change 261201-1412
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason; // a cancel: no retry, no log
    if (!(error instanceof ApiError)) throw error;
    if (attempt > max || !shouldRetry(error)) {
      logApiError(error, { attempts: attempt, durationMs: Date.now() - startedAt });
      throw error;
    }
    const delay = retryDelay(attempt, error);
    logger.debug(`[api] ${error.method} ${error.location} → ... retry ${attempt} of ${max} in ${delay} ms`);
    await wait(delay, options.signal); // a cancel rejects here
  }
}
```

## 3. Not in this change

| Item                                                   | Where it goes                                                                 |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| The retry of React Query                               | Off. Change `261201-1415` sets `retry: false`, so only the API layer retries. |
| An idempotency key, so that a `POST` is safe to repeat | The first feature that needs a safe `POST` retry                              |
| A message "Try again in 30 seconds" in the UI          | A UI change. It reads `retryAfterMs`.                                         |
