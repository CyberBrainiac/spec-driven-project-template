# 261207-1140 — Back app: outbound requests

Status: Implemented
Type: Feature
Depends on: 261207-1139 (the package `zod`)
Decisions: OR1–OR8 (`design.md` §1)

## Description

The back app sends each request to a job platform through one function, `safeFetch()`. It sends only to the allowed hosts over HTTPS, and never to a private address. Each request has a time limit, a size limit, a rate limit for its host, and a log line. `fetchJson()` also checks the shape of the response.
Today the back app has no outbound requests. The first scraper change needs this function, because a URL from a page or a user can point to an internal service.

## What changes

- NEW `ALLOWED_HOSTS`: the one list of the hosts that the back app can call, with the limits of each host (OR1).
- NEW `safeFetch()`: HTTPS only, allowed host only, no private or local IP address, also after a redirect (OR2, OR3).
- `safeFetch()` stops after 10 seconds or 5 MB, and follows 3 redirects at most (OR3, OR4).
- NEW `fetchJson()` checks the JSON response with a `zod` schema and returns only the schema fields (OR5).
- Each request has one log line with the method, the host, the path, the status and the time (OR6).
- Each host has a concurrency limit and a minimum time between two requests (OR7).

## Impact

| Area             | Items                                                                                                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints        | No change                                                                                                                                                                   |
| Files (back app) | NEW `apps/back/src/common/outbound/` (`allowed-hosts.ts`, `address-check.ts`, `host-limiter.ts`, `safe-fetch.ts`, `outbound-request.error.ts`, `index.ts`)                  |
| Tests            | NEW `apps/back/src/common/outbound/address-check.spec.ts`, NEW `apps/back/src/common/outbound/safe-fetch.spec.ts`, NEW `apps/back/src/common/outbound/host-limiter.spec.ts` |
| Docs             | `openspec/project.md` §3 (row `common/outbound/`), §6 conventions ("Calls to other servers")                                                                                |
| Database         | No change                                                                                                                                                                   |
| Front app        | No change                                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — 6 ADDED requirements with 13 scenarios in `outbound-requests`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `CustomException`, `ErrorCodes.EXTERNAL_API_ERROR` and the package `zod` (change `261207-1139`) exist. The new files are marked NEW. The reason of a refusal is the field `reason` of `OutboundRequestError`, not `details.reason`, because `details` goes into the error response (OR8).
- [x] 3. No conflict — a new capability. No other change has outbound requests.
- [x] 4. Decisions — OR1–OR8 are each in one or more requirements or tasks.
- [x] 5. Tests — unit tests with a fake address lookup and a fake transport check all 13 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary terms: Outbound request, Allowed host, Private address.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1140` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
