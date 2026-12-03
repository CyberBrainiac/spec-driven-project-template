# 261203-1041 — Report of each front error

Status: Implemented
Type: Feature
Depends on: 261201-1413 (`logger`, `logApiError()`), 261201-1415 (`makeQueryClient()`)
Decisions: ER1–ER8 (`design.md` §1)

## Description

The front app writes one log entry for each uncaught error, each error of React Query and each error that the feature code reports. The entry gives the source, the error name, the message and the page.
Today only a failed call to the back app writes an entry. A bug in a click handler writes only the default line of the browser. A bug in a `queryFn` writes nothing, because React Query keeps the error in its state.

## What changes

- NEW `reportClientError(error, source)` writes one entry for a front error: `logger.warn` for the source `handled`, `logger.error` for each other source (ER1, ER3).
- NEW `toClientErrorReport()` makes the client error report: source, name, message, stack, page path, time, digest and the fields of an `ApiError` (ER2).
- `reportClientError()` writes no entry for a cancel, for known noise, or for an error that has an entry already (ER4).
- `logApiError()` marks its error as reported, so a failed call has one entry (ER5).
- `reportClientError()` never throws (ER6).
- NEW window listeners report the uncaught errors of the browser from the first script of the page (ER7).
- `makeQueryClient()` reports each error of a `queryFn` or a `mutationFn` (ER8).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                                                 |
| Files (front app) | NEW `apps/front/src/lib/errors/report-error.ts`, NEW `apps/front/src/lib/errors/global-listeners.ts`, NEW `apps/front/src/lib/errors/index.ts`, NEW `apps/front/src/instrumentation-client.ts`, `apps/front/src/lib/api/api-log.ts`, `apps/front/src/lib/query-client.ts` |
| Tests             | NEW `apps/front/src/lib/errors/report-error.spec.ts`, NEW `apps/front/src/lib/errors/report-error.server.spec.ts`, NEW `apps/front/src/lib/errors/global-listeners.spec.ts`, `apps/front/src/lib/query-client.spec.tsx`                                                   |
| Docs              | `openspec/project.md` §3 and §6, `docs/frontend-error-handling.md` (status)                                                                                                                                                                                               |
| Database          | No change                                                                                                                                                                                                                                                                 |
| Front app         | No screen changes. The browser console shows one entry for each uncaught error and each error of React Query.                                                                                                                                                             |

## Validation

- [x] 1. Requirements and scenarios — 7 ADDED requirements with 22 scenarios in 2 deltas (`front-logging` 6/19, `query-cache` 1/3). Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `logger`, `logApiError()` (change `261201-1413`) and `makeQueryClient()` (change `261201-1415`) exist. The new files and functions are marked NEW.
- [x] 3. No conflict — the requirements are ADDED. Change `261201-1413` keeps its requirement "Log of a failed call": the entry of `logApiError()` does not change. No other open change adds requirements to `front-logging` or `query-cache`.
- [x] 4. Decisions — ER1–ER8 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all 22 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer, except lists of names. Active voice, present tense. New glossary terms: Expected error, Uncaught error, Catch point, Client error report.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261203-1041` is the only folder with this ID. The scenario names are unique in each capability.
- [x] 10. Diagrams — this change has no diagram. `docs/frontend-error-handling.md` §4.1 shows the steps (rendered, `yes` on the left, no crossing).
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. The report keeps no query string, headers or form values (ER2, SEC-10.6).
