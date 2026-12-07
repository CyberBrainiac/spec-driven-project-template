# 261207-1142 — Front app: strict CSP

Status: Implemented
Type: Feature
Depends on: 261207-1141 (the security headers of the front app)
Decisions: CP1–CP9 (`design.md` §1)

## Description

Each page of the front app has a strict Content Security Policy with a new nonce for each response. The browser runs only the scripts that have the nonce, so an injected script does not run. The front app logs each violation report of the browser.
Today the front app has no CSP. When an XSS bug gets through, the browser runs the injected script.

## What changes

- NEW `buildCsp()` makes the policy of `design.md` §2.1 from a nonce (CP2). A `style` attribute needs no nonce (CP9).
- NEW `src/proxy.ts` makes a random nonce for each page request and sends the policy (CP3).
- The policy starts in report-only mode. `CSP_MODE=enforce` turns on the block (CP4).
- All pages render on each request: `cacheComponents` and `partialPrefetching` are off, and the root layout waits for the request (CP1).
- NEW Route Handler `POST /api/csp-report` logs each violation report with `logger.warn` (CP5, CP6).
- NEW journey runner (Playwright) for the scenarios that only a browser can check (CP7, CP8).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | NEW front route `POST /api/csp-report`                                                                                                                                                                                                                                                           |
| Files (front app) | NEW `apps/front/src/lib/csp.ts`, NEW `apps/front/src/proxy.ts`, NEW `apps/front/src/app/api/csp-report/route.ts`, `apps/front/src/app/layout.tsx`, `apps/front/next.config.ts`, `apps/front/package.json` (NEW `@playwright/test`, script `test:journey`), NEW `apps/front/playwright.config.ts` |
| Tests             | NEW `apps/front/src/lib/csp.spec.ts`, NEW `apps/front/src/proxy.spec.ts`, NEW `apps/front/src/app/api/csp-report/route.spec.ts`, NEW `apps/front/journey/csp.journey.ts`                                                                                                                         |
| Docs              | `openspec/project.md` §2 (journey runner), §3 (rows), §8 (command, env variable `CSP_MODE`), `openspec/README.md` §7 (journey test location), `CLAUDE.md` (command)                                                                                                                              |
| Database          | No change                                                                                                                                                                                                                                                                                        |
| Front app         | Each page renders on each request. No visible change.                                                                                                                                                                                                                                            |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 10 scenarios in `front-security`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `layout.tsx`, `next.config.ts`, `logger` of `@/lib/logger` and `NEXT_PUBLIC_API_URL` exist. The new files, the route and the package are marked NEW.
- [x] 3. No conflict — change `261207-1141` sends the other headers from `next.config.ts`. The requirements have other names.
- [x] 4. Decisions — CP1–CP9 are each in one or more requirements or tasks.
- [x] 5. Tests — unit tests check 8 scenarios. 2 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary terms: Nonce, Journey test.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1142` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — `POST /api/csp-report` changes no data and has no session, so "other user's object" does not apply. The scenarios cover an invalid input (a large report). Each scenario has its rule ID (SEC-00.3).
