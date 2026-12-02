# Tasks — 261201-1414 Retry of a failed API call

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/api/retry.spec.ts` (NEW) — call `api` with the mock `fetch` and the helpers of `test-utils.ts`. Stub `window` with `vi.stubGlobal('window', {})`, as in the browser. Use `vi.useFakeTimers()`, `vi.advanceTimersByTimeAsync()` and `vi.spyOn(Math, 'random')`. Record the fake time of each `fetch` call with `Date.now()` to check when an attempt starts. Requirements: "Retry of a retryable error", "Retry count of a method", "Wait before a retry", "Wait of Retry-After", "Cancel during a wait", "Log of a retried call".
- [x] Run the tests of the changes `261201-1412` and `261201-1413` again. They must still pass, because their scenarios with a retryable error use `POST`.

Run the tests. They must fail for the expected reason: the API layer sends each request one time, and `ApiError` has no `retryAfterMs`.

## 2. Code (step 5)

- [x] `apps/front/src/lib/api/retry.ts` (NEW) — `maxRetries()`, `shouldRetry()`, `retryDelay()`, `parseRetryAfter()`, `wait()` (AR1–AR7, `design.md` §2).
- [x] `apps/front/src/lib/api/api-error.ts` — add `retryAfterMs`. `apiErrorFromResponse()` reads the header `Retry-After` with `parseRetryAfter()` (AR9).
- [x] `apps/front/src/lib/api/client.ts` — add the option `retry` and the retry loop. Move the call of `logApiError()` after the last attempt. One attempt is `sendAttempt()` (AR2, AR7, AR8, `design.md` §2).
- [x] `apps/front/src/lib/api/api-log.ts` — `logApiRetry()` writes the debug line before a retry, with the same summary as `logApiError()` (AR8).

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```
