# 261207-1138 — Back app: CSRF guards

Status: Implemented
Type: Feature
Depends on: 261207-1137 (the order of the global guards, `ProbeController`)
Decisions: CS1–CS5 (`design.md` §1)

## Description

The back app refuses a request that another site sends through the browser of the customer. It accepts a request body only as JSON, and refuses a request that the browser marks as cross-site, except a link.
Today a page on another site can send a form or a `fetch` to the back app. When the login change puts the session in a cookie, the browser adds the cookie to such a request.

## What changes

- NEW global `JsonBodyGuard`: a request with a body and a type other than `application/json` gets `415` with the NEW error code `UNSUPPORTED_MEDIA_TYPE` (CS1, CS2).
- NEW global `CrossSiteGuard`: a request with `Sec-Fetch-Site: cross-site` gets `403`, except a `GET` or `HEAD` link (`Sec-Fetch-Mode: navigate`) (CS3).
- The guard order is: rate limit, cross-site, JSON body, session, role (CS4).
- NEW test helper `crossSite()` (CS5).

## Impact

| Area             | Items                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints        | All matched routes: `415` for a body that is not JSON, `403` for a cross-site request that is not a link.                                         |
| Files (back app) | NEW `apps/back/src/common/csrf/json-body.guard.ts`, NEW `apps/back/src/common/csrf/cross-site.guard.ts`, `apps/back/src/app.module.ts`            |
| Files (shared)   | `packages/shared/src/error-codes.ts` (`UNSUPPORTED_MEDIA_TYPE`, `CODE_BY_STATUS[415]`), `packages/shared/src/http-status-messages.ts` (415)       |
| Tests            | NEW `apps/back/test/csrf.e2e-spec.ts`, NEW `apps/back/test/helpers/cross-site.ts`                                                                 |
| Docs             | `openspec/project.md` §4 (registration steps: guard order)                                                                                        |
| Database         | No change                                                                                                                                         |
| Front app        | No change. The API layer sends each body as JSON (change `261201-1412`). The browser sends `Sec-Fetch-Site: same-site` from the front app origin. |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 8 scenarios in `access-control`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `AppModule`, `ProbeController`, `ERROR_TABLE`, `CODE_BY_STATUS` and `HTTP_STATUS_MESSAGES` exist. The new files and the code `UNSUPPORTED_MEDIA_TYPE` are marked NEW.
- [x] 3. No conflict — the requirements of change `261207-1137` in `access-control` have other names and do not change. CORS preflight requests end in the CORS middleware, before the guards, so the `cors` requirements do not change.
- [x] 4. Decisions — CS1–CS5 are each in one or more requirements or tasks.
- [x] 5. Tests — `http` tests check all 8 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Cross-site request.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1138` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — the scenarios are the "cross-site request" cases of SEC-00.1. Each scenario has its rule ID (SEC-00.3).
