# 261201-1414 — Retry of a failed API call

Status: Implemented
Type: Feature
Depends on: 261201-1412 (`request()`, `ApiError`, the codes `NETWORK_ERROR` and `SERVICE_UNAVAILABLE`, the CORS header `Retry-After`), 261201-1413 (`logApiError()`, `logger`)
Decisions: AR1–AR9 (`design.md` §1)

## Description

The API layer sends a request again when the error is retryable: no response, a timeout, `429`, `502`, `503` or `504`. Before each new attempt it waits longer, or it waits the time that the server gives in `Retry-After`.
Without a retry, one failed attempt ends the call. A short network break or a restart of the back app then shows an error to the customer.

## What changes

- An `ApiError` with `retryable: true` gets up to 3 retries (AR1, AR3).
- `GET`, `PUT` and `DELETE` retry by default. `POST` and `PATCH` retry only when the call gives the option `retry` (AR2).
- The waits are about 1 s, 2 s and 4 s, with a random part (AR4).
- The time of a valid `Retry-After` replaces the wait. In a Server Component, a `Retry-After` of more than 10 s stops the retries (AR5, AR6).
- A cancel during a wait stops the call at once, with no log (AR7).
- The log entry comes one time, after the last attempt. Each retry writes a debug line in development (AR8).
- `ApiError` gets `retryAfterMs` (AR9).

## Impact

| Area              | Items                                                                                                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                             |
| Files (front app) | NEW `apps/front/src/lib/api/retry.ts`, `apps/front/src/lib/api/client.ts` (retry loop, option `retry`), `apps/front/src/lib/api/api-error.ts` (`retryAfterMs`), `apps/front/src/lib/api/api-log.ts` (`logApiRetry()`) |
| Tests             | NEW `apps/front/src/lib/api/retry.spec.ts`                                                                                                                                                                            |
| Docs              | `docs/api-layer-client.md` §5                                                                                                                                                                                         |
| Database          | No change                                                                                                                                                                                                             |
| Front app         | No screen changes. A short break of the back app no longer shows an error.                                                                                                                                            |

## Validation

- [x] 1. Requirements and scenarios — 6 ADDED requirements with 20 scenarios. Each requirement has one or more scenarios. Each scenario has WHEN and THEN (script check).
- [x] 2. Names exist — `request()`, `ApiError`, `apiErrorFromResponse()`, `RequestOptions`, `NETWORK_ERROR`, `SERVICE_UNAVAILABLE` and the CORS header `Retry-After` come from change `261201-1412`. `logApiError()` and `logger` come from change `261201-1413`. `retry.ts`, `retryAfterMs` and `retry.spec.ts` are marked NEW.
- [x] 3. No conflict — "Log of a retried call" adds to "Log of a failed call" (change `261201-1413`) and keeps one entry for each call. The scenarios of the changes `261201-1412` and `261201-1413` with a retryable error use `POST`, which gets no retry by default.
- [x] 4. Decisions — AR1–AR9 are each in one or more requirements or tasks (script check).
- [x] 5. Tests — the unit tests check all 20 scenarios with fake timers. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word (script check). Sentences have 25 words or fewer, except lists of names (script check). Active voice, present tense. 2 new glossary terms in `README.md` §10.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261201-1414` is the only folder with this ID. The scenario names are unique (script check).
- [x] 10. Diagrams — this change has no diagram. The retry diagrams of `docs/api-layer-client.md` §3.1 and §5 follow `diagrams.md` (rendered with Mermaid 11).
