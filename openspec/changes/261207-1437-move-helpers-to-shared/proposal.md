# 261207-1437 — Move helpers to the shared package

Status: Implemented
Type: Feature
Depends on: 261207-1427 (the Vitest runner of `packages/shared` and the rule `no-test` of `pnpm helpers:check`)
Decisions: MH1–MH4 (`design.md` §1)

## Description

Both apps can import `wait()`, `parseRetryAfter()` and `errorType()` from `@repo/shared`. Each helper has its own unit test in `packages/shared`.
Today the front app has `wait()` and `parseRetryAfter()`, and the back app has `errorType()`. The other app cannot import them and must write a copy. For example, the back app needs `parseRetryAfter()` when a job platform sends `429` with `Retry-After`.

## What changes

- NEW `packages/shared/src/utils/async.ts` with `wait()`, `http.ts` with `parseRetryAfter()` and `error.ts` with `errorType()`. The code of the functions does not change (MH1).
- `@repo/shared` exports the 3 helpers. The front app and the back app import them from `@repo/shared`. The old files do not export them any more (MH2).
- NEW unit tests of the 3 helpers next to them. The tests of the API layer and of `toAppError()` stay (MH3).
- `docs/general-utility.md` and `docs/api-layer-client.md` give the new files (MH4).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                 |
| Files     | NEW `packages/shared/src/utils/async.ts`, NEW `packages/shared/src/utils/http.ts`, NEW `packages/shared/src/utils/error.ts`, `packages/shared/src/index.ts`, `apps/front/src/lib/api/retry.ts`, `apps/front/src/lib/api/client.ts`, `apps/front/src/lib/api/api-error.ts`, `apps/back/src/common/errors/error-handlers.ts`, `apps/back/src/common/errors/to-app-error.ts` |
| Tests     | NEW `packages/shared/src/utils/async.spec.ts`, NEW `packages/shared/src/utils/http.spec.ts`, NEW `packages/shared/src/utils/error.spec.ts`                                                                                                                                                                                                                                |
| Docs      | `docs/general-utility.md` §2, §4.5, §4.7, §4.8, `docs/api-layer-client.md` (table of the parts)                                                                                                                                                                                                                                                                           |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                 |
| Front app | No change in behavior                                                                                                                                                                                                                                                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — `shared-helpers`: 3 ADDED requirements with 7 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `retry.ts`, `client.ts`, `api-error.ts`, `error-handlers.ts`, `to-app-error.ts`, their tests and `docs/api-layer-client.md` exist. The Vitest runner of `packages/shared` and `pnpm helpers:check` come in change `261207-1427`. The new files are marked NEW.
- [x] 3. No conflict — `shared-helpers` is a new capability. Change `261207-1427` adds requirements to `helper-index` and `input-validation` only.
- [x] 4. Decisions — MH1–MH4 are each in one or more requirements or tasks.
- [x] 5. Tests — Vitest in `packages/shared` checks the 7 scenarios. A run of the current code gives the values of the scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. No new glossary term ("Helper" comes in change `261207-1427`).
- [x] 8. Description — a feature explanation, then the limit of today with one example. No history of the work.
- [x] 9. Change ID — `261207-1437` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data.
- [x] 12. Helpers — the change moves 3 listed helpers. A task updates their rows in `docs/general-utility.md`.
