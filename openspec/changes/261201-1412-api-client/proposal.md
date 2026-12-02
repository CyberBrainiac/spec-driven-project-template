# 261201-1412 — API client: request and response unwrap

Status: Implemented
Type: Feature
Depends on: 261126-1154 (`ErrorResponse`), 261126-1155 (`SuccessResponse`)
Decisions: AC1–AC12 (`design.md` §1)

## Description

The front app sends each request to the back app through one API layer, in the browser and in Server Components. A call gives the data of the success response, or throws an `ApiError` with the error code, the status, the message and the details.
Today the front app has no code that calls the back app. The browser also blocks each call, because the back app does not allow requests from another origin.

## What changes

- NEW `api.get()`, `api.post()`, `api.put()`, `api.patch()` and `api.delete()` in `apps/front/src/lib/api/` send JSON requests to `NEXT_PUBLIC_API_URL` (AC1–AC3, AC12).
- A success response gives its `data`. A `204` gives `null` (AC4).
- An error response, a response that is not an API response, a network error and a timeout become an `ApiError` (AC5–AC8).
- Each attempt has a timeout of 30 seconds. A cancel by the caller rejects with the `AbortError` of the signal (AC9).
- `@repo/shared` gets the error codes `NETWORK_ERROR` and `SERVICE_UNAVAILABLE`. The back app converts an `HttpException` with the status 503 to `SERVICE_UNAVAILABLE` (AC6).
- The back app allows requests from the origin in `CORS_ORIGIN` (default `http://localhost:3001`) and shows the `Retry-After` header to the browser (AC10).
- The front app gets Vitest for unit tests (AC11).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | Each route: the back app adds the CORS headers for the front origin, and answers the CORS preflight (`OPTIONS`). No new endpoint.                                                                                                                                                          |
| Files (shared)    | `packages/shared/src/error-codes.ts`, `packages/shared/src/app-error.ts` (comment of `status`)                                                                                                                                                                                             |
| Files (front app) | NEW `apps/front/src/lib/api/client.ts`, NEW `apps/front/src/lib/api/api-error.ts`, NEW `apps/front/src/lib/api/index.ts`, NEW `apps/front/.env.example`, NEW `apps/front/vitest.config.ts`, `apps/front/package.json` (`test` script, `vitest`), `apps/front/tsconfig.json` (Vitest types) |
| Files (back app)  | NEW `apps/back/src/configure-app.ts`, `apps/back/src/main.ts`                                                                                                                                                                                                                              |
| Tests             | NEW `apps/front/src/lib/api/client.spec.ts`, NEW `apps/back/test/cors.e2e-spec.ts`, `apps/back/src/common/errors/to-app-error.spec.ts` (one new test)                                                                                                                                      |
| Docs              | `openspec/project.md` (§2, §3, §6, §7, §8), `openspec/README.md` (§7, §10), `CLAUDE.md` (front test command), `docs/api-layer-client.md`, `docs/backend-error-handling.md` §9                                                                                                              |
| Database          | No change                                                                                                                                                                                                                                                                                  |
| Front app         | No screen changes. The API layer is ready for the first feature.                                                                                                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — 9 ADDED requirements with 24 scenarios in 3 deltas (`api-client` 7/19, `cors` 1/4, `error-handling` 1/1). Each requirement has one or more scenarios. Each scenario has WHEN and THEN (script check).
- [x] 2. Names exist — `apps/back/src/main.ts`, `apps/back/src/common/errors/to-app-error.spec.ts`, `apps/back/test/`, `apps/front/package.json`, `packages/shared/src/error-codes.ts`, `packages/shared/src/app-error.ts`, `isErrorCode()`, `CODE_BY_STATUS`, `HTTP_STATUS_MESSAGES` and the route `GET /` exist. `client.ts`, `api-error.ts`, `index.ts`, `vitest.config.ts`, `.env.example`, `configure-app.ts` and the test files are marked NEW. The paths `/vacancies` and `/companies` do not exist on purpose (shared data of the delta).
- [x] 3. No conflict — "Service unavailable exception" agrees with rule 4 of "Code of an HTTP exception" (change `261124-0853`). No other open change has the capabilities `api-client` or `cors`.
- [x] 4. Decisions — AC1–AC12 are each in one or more requirements or tasks (script check).
- [x] 5. Tests — the unit tests check the scenarios of `api-client` and `error-handling`. The e2e test checks the 4 scenarios of `cors`. No `(journey)` mark. The scenarios with a retryable error use `POST`, so they stay true after change `261201-1414`.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word (script check). Sentences have 25 words or fewer, except lists of names (script check). Active voice, present tense. 7 new glossary terms in `README.md` §10.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261201-1412` is the only folder with this ID. The scenario names of `api-client` (changes `261201-1412` to `261201-1415`) and of `error-handling` (changes `261124-0853`, `261126-1154`, `261126-1156` and this change) are unique (script check).
- [x] 10. Diagrams — this change has no diagram. The diagrams of `docs/api-layer-client.md` follow `diagrams.md` (rendered with Mermaid 11).
