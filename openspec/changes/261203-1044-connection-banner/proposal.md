# 261203-1044 — Connection banner

Status: Implemented
Type: Feature
Depends on: 261201-1414 (the attempts and retries of `request()`)
Decisions: CB1–CB5 (`design.md` §1)

## Description

A banner at the top of each page tells the customer that the browser is offline, or that the back app does not answer. The banner goes away when the connection comes back.
Today each failed call shows only its own error. The customer cannot tell a problem of one page from a problem of the whole app.

## What changes

- NEW connection status: `online`, `offline` or `server-unreachable` (CB1).
- NEW `setServerReachable()` keeps a server flag in the browser only. It does not set the flag while the browser is offline (CB2).
- The API layer sets the server unreachable after a call fails with `NETWORK_ERROR`, and reachable after each response. A timeout and a cancel do not change it (CB3).
- NEW `ConnectionBanner` shows "You are offline. Some data can be old." or "Cannot reach the server. Try again later.", and nothing when online (CB4).
- The root layout renders `ConnectionBanner` above each page (CB5).

## Impact

| Area              | Items                                                                                                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                     |
| Files (front app) | NEW `apps/front/src/lib/connection-status.ts`, NEW `apps/front/src/components/connection-banner.tsx`, `apps/front/src/lib/api/client.ts`, `apps/front/src/app/layout.tsx`                                                     |
| Tests             | NEW `apps/front/src/lib/connection-status.spec.ts`, NEW `apps/front/src/lib/connection-status.server.spec.ts`, NEW `apps/front/src/components/connection-banner.spec.tsx`, NEW `apps/front/src/lib/api/server-status.spec.ts` |
| Docs              | `openspec/project.md` §3, `docs/api-layer-client.md` §3.1                                                                                                                                                                     |
| Database          | No change                                                                                                                                                                                                                     |
| Front app         | A banner shows above each page when the browser is offline or the back app does not answer.                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 12 scenarios in 2 deltas (`front-error-ui` 2/8, `api-client` 1/4). Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `request()` and `client.ts` (changes `261201-1412`, `261201-1414`), `layout.tsx`, `Providers` and `ERROR_TABLE` exist. The new files are marked NEW.
- [x] 3. No conflict — the requirements are ADDED. The `api-client` requirements of the changes `261201-1412` to `261201-1414` do not change: the call gives the same result and the same log. The changes `261203-1042` and `261203-1043` add other requirements to `front-error-ui`, with other names.
- [x] 4. Decisions — CB1–CB5 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all 12 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Connection status.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261203-1044` is the only folder with this ID. The scenario names are unique in each capability.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. The server flag is browser state only, so one request on the Next server cannot change the banner of another customer (CB2).
