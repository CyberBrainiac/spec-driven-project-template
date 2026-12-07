# 261207-1135 — Back app: security headers, body limit and rate limit

Status: Implemented
Type: Feature
Depends on: none
Decisions: HH1–HH6 (`design.md` §1)

## Description

Each response of the back app has the security headers that stop framing, type guessing and plain HTTP. The back app refuses a body over 100 kB and limits each IP address to 100 requests in one minute.
Today the back app sends `X-Powered-By: Express`, no security headers, and has no rate limit. The `http` tests have no shared helpers to build the app as `main.ts` does.

## What changes

- `configureApp()` adds `helmet()` with `X-Frame-Options: DENY` and a CSP for a JSON API (HH1).
- A body over 100 kB gets `413` with the NEW error code `PAYLOAD_TOO_LARGE` (HH2, HH3).
- NEW global rate limit with `@nestjs/throttler`: 100 requests in 60 seconds for each IP address, then `429` with `Retry-After` (HH4, HH5).
- NEW test helpers `createTestApp()`, `expectSafeError()` and `expectNoSecretKeys()` in `apps/back/test/helpers/` (HH6).

## Impact

| Area             | Items                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints        | All: new response headers. All: `429` after 100 requests in one minute from one IP address.                                                |
| Files (back app) | `apps/back/src/configure-app.ts`, `apps/back/src/app.module.ts`, `apps/back/package.json` (NEW dependencies `helmet`, `@nestjs/throttler`) |
| Files (shared)   | `packages/shared/src/error-codes.ts` (`PAYLOAD_TOO_LARGE`, `CODE_BY_STATUS[413]`)                                                          |
| Specs            | `error-handling`: the scenario "HTTP exception with a status not in the table" uses `422`, because `413` now has a code (MODIFIED)         |
| Tests            | NEW `apps/back/test/http-security.e2e-spec.ts`, NEW `apps/back/test/helpers/test-app.ts`, NEW `apps/back/test/helpers/expect-safe.ts`      |
| Docs             | `openspec/project.md` §3 (row `apps/back/test/helpers/`), §4 registration steps (global guard)                                             |
| Database         | No change                                                                                                                                  |
| Front app        | No change. The API layer already waits for `Retry-After` (change `261201-1414`).                                                           |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 6 scenarios in `http-security`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `configureApp()`, `AppModule`, `ERROR_TABLE`, `CODE_BY_STATUS` and `HTTP_STATUS_MESSAGES[413]` exist. The new files, packages and the code `PAYLOAD_TOO_LARGE` are marked NEW.
- [x] 3. No conflict — the scenario "HTTP exception with a status not in the table" of `error-handling` used `413`. The MODIFIED delta moves it to `422`. The requirement "Requests from the front app" of `cors` does not change. `helmet()` does not touch the CORS headers.
- [x] 4. Decisions — HH1–HH6 are each in one or more requirements or tasks.
- [x] 5. Tests — `http` tests check all 6 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1135` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint. Each scenario has its rule ID (SEC-00.3).
