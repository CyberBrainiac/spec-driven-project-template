# 261208-1521 — Request ID

Status: Implemented
Type: Feature
Depends on: none
Decisions: RQ1–RQ7 (`design.md` §1)

## Description

Each response of the back app has the header `X-Request-Id`. The error log line, the error response and the front log entry of a failed call have the same ID. A developer can find the back log line of an error that the front log shows.
Today a log line has only the time and the path. Two requests to one path at the same time cannot be told apart.

## What changes

- NEW middleware gives each request an ID and sends it in the header `X-Request-Id` (RQ1, RQ2).
- The middleware keeps a safe ID from the request header `X-Request-Id`, for example from a proxy. It replaces each other value (RQ3).
- `AppError` gets the field `requestId`. `AllExceptionsFilter` sets it, and the first log line has `req=<id>` (RQ4).
- The error response gets `metadata.requestId` (RQ5).
- `ApiError` of the front app gets `requestId` from `metadata.requestId`, and the log entry of a failed call has it (RQ6).
- Logs outside the error log do not get the ID yet (RQ7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | Each response has the header `X-Request-Id`. Each error response has `metadata.requestId`.                                                                                                                                                                                                                                                                                                                                                                                      |
| Files     | NEW `apps/back/src/common/request-id/request-id.middleware.ts`, `apps/back/src/configure-app.ts`, `apps/back/src/common/auth/session-user.ts` (request type), `apps/back/src/common/filters/all-exceptions.filter.ts`, `apps/back/src/common/errors/to-error-response.ts`, `apps/back/src/common/errors/error-logger.ts`, `packages/shared/src/app-error.ts`, `packages/shared/src/api-response.ts`, `apps/front/src/lib/api/api-error.ts`, `apps/front/src/lib/api/api-log.ts` |
| Tests     | NEW `apps/back/src/common/request-id/request-id.middleware.spec.ts`, NEW `apps/back/test/request-id.e2e-spec.ts`, `apps/back/src/common/filters/all-exceptions.filter.spec.ts`, `apps/back/src/common/errors/error-logger.spec.ts`, `apps/front/src/lib/api/api-log.spec.ts`                                                                                                                                                                                                    |
| Docs      | `docs/backend-error-handling.md` (log line and error response), `docs/api-layer-client.md` (log entry), `docs/security.md` §0.7                                                                                                                                                                                                                                                                                                                                                 |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Front app | The log entry of a failed call has `requestId`. No change on the screen.                                                                                                                                                                                                                                                                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — `request-id`: 2 ADDED requirements with 6 scenarios. `error-handling`: 2 ADDED requirements with 4 scenarios. `api-client`: 1 MODIFIED requirement with 7 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `configureApp()`, `AllExceptionsFilter`, `toErrorResponse()`, `logError()`, `AppError`, `ErrorMetadata`, `ApiError`, `logApiError()`, `RequestWithUser` and `ProbeController` exist. The middleware, `requestId` and `metadata.requestId` are marked NEW.
- [x] 3. No conflict — "Log of a failed call" changes only here. The scenarios of "Error response body" stay valid: the mock request of those tests has no ID, so the body has no `metadata.requestId`.
- [x] 4. Decisions — RQ1–RQ3: `request-id` requirements. RQ4: "Request ID in the error log". RQ5: "Request ID in the error response". RQ6: "Log of a failed call". RQ7: no requirement, a task in the docs.
- [x] 5. Tests — unit and e2e tests check all 17 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Request ID" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1521` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint. The ID from the request has a format check against fake log lines (SEC-03.10).
- [x] 12. Helpers — no helper fits. The format check is one regular expression in the middleware.
