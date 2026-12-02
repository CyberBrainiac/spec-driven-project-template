# Tasks — 261201-1413 Console log of a failed API call

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/logger.spec.ts` (NEW) — set `process.env.NODE_ENV` in each test with `vi.stubEnv()`, and restore it with `vi.unstubAllEnvs()`. Requirement: "Logger levels".
- [x] `apps/front/src/lib/api/test-utils.ts` (NEW) — move the helpers of `client.spec.ts` (`jsonResponse()`, `textResponse()`, `errorBody()`, `waitingFetch()`, `rejection()`) here, so that each test file of the API layer uses them. `client.spec.ts` mutes `console.warn` and `console.error`.
- [x] `apps/front/src/lib/api/api-log.spec.ts` (NEW) — call `api` with the mock `fetch` of `client.spec.ts`. For the time of 120 ms, the mock resolves after `vi.advanceTimersByTimeAsync(120)`. Requirements: "Log of a failed call", "Log without secrets", "Safe log".

Run the tests. They must fail for the expected reason: `logger.ts` does not exist, and a failed call writes nothing to the console.

## 2. Code (step 5)

- [x] `apps/front/src/lib/logger.ts` (NEW) — `logger` (AL1).
- [x] `apps/front/src/lib/api/api-log.ts` (NEW) — `logApiError()`, `ApiLogContext` (AL2–AL6, `design.md` §2).
- [x] `apps/front/src/lib/api/client.ts` — keep `Date.now()` at the start of `request()`. Call `logApiError(error, { attempts: 1, durationMs })` before the call rejects with an `ApiError`. Do not call it for a cancel (AL2, AL3).
- [x] `openspec/project.md` §6 — add the row "Front log: use `logger` of `@/lib/logger`. Do not call `console.*` directly." (AL1).
- [ ] At the archive (README §9): make `openspec/specs/front-logging/spec.md`. Purpose: all front code writes to the console through one logger, and the production console of the customer has no debug lines.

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
