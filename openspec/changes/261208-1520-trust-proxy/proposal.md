# 261208-1520 — Client IP address behind a proxy

Status: Implemented
Type: Feature
Depends on: none
Decisions: TP1–TP6 (`design.md` §1)

## Description

The back app can run behind a proxy or a load balancer. The env variable `TRUST_PROXY` tells the number of proxies in front of the back app. The rate limit then counts the requests of each client IP address.
Today the back app sees the address of the proxy in each request. Behind a proxy, all clients share one limit of 100 requests in 60 seconds, and one busy client blocks all others.

## What changes

- NEW env variable `TRUST_PROXY`: the number of proxies, 0 to 5, default 0 (TP1–TP3).
- `configureApp()` sets the Express setting `trust proxy` to that number (TP4).
- The rate limit uses the client IP address that Express finds. `ThrottlerGuard` does not change (TP5).
- `docs/security.md` gets the rule SEC-09.8: the back app reads `X-Forwarded-For` only from the trusted proxies (TP6).

## Impact

| Area      | Items                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------ |
| Endpoints | No change. The rate limit of each route counts the client IP address.                            |
| Files     | `apps/back/src/configure-app.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example` |
| Tests     | `apps/back/test/http-security.e2e-spec.ts`, `apps/back/src/common/config/env.spec.ts`            |
| Docs      | `docs/security.md` §9 (SEC-09.8) and §0.7, `openspec/project.md` §8 (env table)                  |
| Deploy    | Set `TRUST_PROXY` to the number of proxies of the host, for example 1 behind one load balancer.  |
| Database  | No change                                                                                        |
| Front app | No change                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — `http-security`: 1 ADDED requirement with 3 scenarios. `back-config`: 1 ADDED requirement with 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `configureApp()`, `parseEnv()`, `ThrottlerGuard`, `createTestApp()` and `http-security.e2e-spec.ts` exist. `TRUST_PROXY` and the rule SEC-09.8 are marked NEW.
- [x] 3. No conflict — the requirement "Rate limit" does not change. "Env check at startup" changes only in change `261208-1519`.
- [x] 4. Decisions — TP1, TP2, TP4–TP6: requirement "Client IP address behind a proxy". TP3: requirement "Trusted proxy variable". TP6: also a task in `docs/security.md`.
- [x] 5. Tests — e2e tests and unit tests check all 5 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Trusted proxy" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1520` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint. Each scenario of the rate limit has its rule ID (SEC-09.8).
- [x] 12. Helpers — no helper fits. The change adds no helper.
