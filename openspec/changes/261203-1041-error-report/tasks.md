# Tasks — 261203-1041 Report of each front error

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/errors/report-error.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirements: "Client error report" (except "Report on the Next server"), "Entry of a front error", "One entry for each error", "No entry for a cancel or noise", "Safe report". For "Failed call that reaches an error boundary", use the helpers of `apps/front/src/lib/api/test-utils.ts`.
- [x] `apps/front/src/lib/errors/report-error.server.spec.ts` (NEW) — environment `node`. Scenario: "Report on the Next server".
- [x] `apps/front/src/lib/errors/global-listeners.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Global error listeners". Call the remove function of `installGlobalErrorListeners()` after each test. jsdom has no `PromiseRejectionEvent`: dispatch `Object.assign(new Event('unhandledrejection'), { reason })`. For "Listeners start with the page", call `vi.resetModules()` and then `await import('@/instrumentation-client')`.
- [x] `apps/front/src/lib/query-client.spec.tsx` — add the requirement "Report of a query error".

Run the tests. They must fail for the expected reason: `@/lib/errors` does not exist, and an error of a `queryFn` writes nothing to the console.

## 2. Code (step 5)

- [x] `apps/front/src/lib/errors/report-error.ts` (NEW) — `ClientErrorSource`, `ClientErrorReport`, `toClientErrorReport()`, `reportClientError()`, `markErrorReported()` (ER1–ER6, `design.md` §2).
- [x] `apps/front/src/lib/errors/global-listeners.ts` (NEW) — `installGlobalErrorListeners()` (ER7).
- [x] `apps/front/src/lib/errors/index.ts` (NEW) — export the functions and the types of the 2 files (ER1).
- [x] `apps/front/src/instrumentation-client.ts` (NEW) — call `installGlobalErrorListeners()` (ER7, `design.md` §2).
- [x] `apps/front/src/lib/api/api-log.ts` — call `markErrorReported(error)` in `logApiError()`, after the entry (ER5).
- [x] `apps/front/src/lib/query-client.ts` — add `queryCache` and `mutationCache` with `onError` (ER8).
- [x] `openspec/project.md` §3 — add the rows `apps/front/src/lib/errors/` ("Error report and messages of the front app, `docs/frontend-error-handling.md`") and `apps/front/src/instrumentation-client.ts` ("Runs before React starts: the global error listeners").
- [x] `openspec/project.md` §6 — add the row "Front errors: an uncaught error needs no code. Report a caught error with `reportClientError(error, 'handled')` of `@/lib/errors` only when the developer must know. The rules are in `docs/frontend-error-handling.md` §6."
- [x] `docs/frontend-error-handling.md` — update the status line.
- [ ] At the archive (README §9): add the requirements to `openspec/specs/front-logging/spec.md` and `openspec/specs/query-cache/spec.md`.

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

## 4. Results

Before the code: 4 test files failed. `report-error.spec.ts`, `report-error.server.spec.ts` and `global-listeners.spec.ts` did not load, because `@/lib/errors` did not exist. In `query-client.spec.tsx`, "Bug in a queryFn" and "Bug in a mutationFn" failed: `console.error` was called 0 times. "Failed call in a queryFn" passed, because the API layer already writes one entry.

After the code: `pnpm --filter front test` passed (10 files, 80 tests), `pnpm build` and `pnpm lint` passed. Manual check with `next start` and Chromium: a throw in a timer wrote `[window.error] TypeError: data.map is not a function on /`, and a promise with no `catch` wrote `[unhandledrejection] Error: Copy failed on /`. The page URL had `?token=abc`, and the entries have no query string.

Security review checklist (`docs/security/guide.md` §13): no route, input, dependency, secret or outbound request. The entries have no query string, headers or form values (SEC-10.6). No empty `catch` (SEC-10.3).
