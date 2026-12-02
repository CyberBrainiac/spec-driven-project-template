# 261201-1413 — Console log of a failed API call

Status: Implemented
Type: Feature
Depends on: 261201-1412 (`request()`, `ApiError`)
Decisions: AL1–AL6 (`design.md` §1)

## Description

The API layer writes one log entry for each failed call to the back app. The entry gives the method, the path, the status, the error code, the message, the number of attempts and the time. It goes to the browser console, or to the terminal of the Next server for a Server Component.
Without the log, a developer sees a failed call only when the UI code catches the error and shows it.

## What changes

- NEW `logger` in `apps/front/src/lib/logger.ts` with `debug()`, `info()`, `warn()` and `error()`. `debug()` and `info()` write nothing in production (AL1).
- NEW `logApiError()` writes one entry when a call rejects with an `ApiError`: `warn` for a 4xx status, `error` for each other status (AL2, AL3).
- The entry is one summary line and a plain object with the fields of the error (AL4).
- The entry has no query string, no headers and no request body (AL5).
- A cancel writes no entry. A failure of the console does not change the result of the call (AL3, AL6).

## Impact

| Area              | Items                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                               |
| Files (front app) | NEW `apps/front/src/lib/logger.ts`, NEW `apps/front/src/lib/api/api-log.ts`, `apps/front/src/lib/api/client.ts`                                                                                         |
| Tests             | NEW `apps/front/src/lib/logger.spec.ts`, NEW `apps/front/src/lib/api/api-log.spec.ts`, NEW `apps/front/src/lib/api/test-utils.ts` (helpers), `apps/front/src/lib/api/client.spec.ts` (uses the helpers) |
| Docs              | `openspec/project.md` §6 (use `logger`), `docs/api-layer-client.md` §6                                                                                                                                  |
| Database          | No change                                                                                                                                                                                               |
| Front app         | No screen changes. The browser console shows the failed calls.                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 11 scenarios in 2 deltas (`api-client` 3/8, `front-logging` 1/3). Each requirement has one or more scenarios. Each scenario has WHEN and THEN (script check).
- [x] 2. Names exist — `request()`, `ApiError` and `client.ts` come from change `261201-1412`. `logger.ts`, `api-log.ts` and the test files are marked NEW.
- [x] 3. No conflict — change `261201-1414` adds "Log of a retried call", which keeps one entry for each call. No other change has the capability `front-logging`.
- [x] 4. Decisions — AL1–AL6 are each in one or more requirements or tasks (script check).
- [x] 5. Tests — the unit tests check all 11 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word (script check). Sentences have 25 words or fewer, except lists of names (script check). Active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261201-1413` is the only folder with this ID. The scenario names are unique (script check).
- [x] 10. Diagrams — this change has no diagram.
