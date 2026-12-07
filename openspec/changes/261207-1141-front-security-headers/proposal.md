# 261207-1141 — Front app: security headers

Status: Implemented
Type: Feature
Depends on: none
Decisions: FH1–FH4 (`design.md` §1)

## Description

Each page and file of the front app has the security headers that stop framing, type guessing, plain HTTP and leaks of the full URL to other sites. The front app does not tell its framework in a header.
Today the front app sends `X-Powered-By: Next.js` and no security headers.

## What changes

- NEW `SECURITY_HEADERS` list: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security` (FH1, FH2).
- `next.config.ts` sends the list on each path and sets `poweredByHeader: false` (FH3).
- `images.remotePatterns` stays empty. A later change adds exact hosts (FH4).

## Impact

| Area              | Items                                                                     |
| ----------------- | ------------------------------------------------------------------------- |
| Endpoints         | No change                                                                 |
| Files (front app) | NEW `apps/front/src/lib/security-headers.ts`, `apps/front/next.config.ts` |
| Tests             | NEW `apps/front/src/lib/security-headers.spec.ts`                         |
| Docs              | `openspec/project.md` §3 (row `src/lib/security-headers.ts`)              |
| Database          | No change                                                                 |
| Front app         | No visible change. Each response has the security headers.                |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 4 scenarios in `front-security`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `next.config.ts` exists. The new files are marked NEW.
- [x] 3. No conflict — change `261207-1142` adds the CSP header in `proxy.ts`, not in this list.
- [x] 4. Decisions — FH1–FH4 are each in one or more requirements or tasks.
- [x] 5. Tests — unit tests check all 4 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1141` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
