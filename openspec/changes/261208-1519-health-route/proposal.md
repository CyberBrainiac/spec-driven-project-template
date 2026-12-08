# 261208-1519 — Health route of the back app

Status: Implemented
Type: Feature
Depends on: none
Decisions: HR1–HR6 (`design.md` §1)

## Description

A host, a load balancer or a container check can ask the back app if it runs. `GET /health` returns `200` with the status and the version of the deploy.
Today only `GET /` exists. It returns `Hello World!` and tells nothing about the version that runs.

## What changes

- NEW module `HealthModule` with the public route `GET /health` (HR1, HR2).
- The route has no rate limit (HR3).
- The data is `{ status: 'ok', version }`. The version comes from the NEW env variable `APP_VERSION`, with the default `unknown` (HR4).
- `GET /` does not change (HR5).
- `parseEnv()` checks `APP_VERSION`. The requirement "Env check at startup" names no fixed list of variables, so later variables do not change it (HR6).

## Impact

| Area      | Items                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /health` (public, no rate limit)                                                                                                                                                   |
| Files     | NEW `apps/back/src/health/health.module.ts`, NEW `apps/back/src/health/health.controller.ts`, `apps/back/src/app.module.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example` |
| Tests     | NEW `apps/back/test/health.e2e-spec.ts`, `apps/back/src/common/config/env.spec.ts`                                                                                                          |
| Docs      | `openspec/project.md` §3 (map) and §8 (env table), `docs/security.md` §0.7                                                                                                                  |
| Database  | No change                                                                                                                                                                                   |
| Front app | No change                                                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — `health`: 1 ADDED requirement with 3 scenarios. `back-config`: 1 MODIFIED requirement with 4 scenarios, 1 ADDED requirement with 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `parseEnv()`, `EnvError`, `AppController`, `ThrottlerGuard`, `ResponseInterceptor` and `@Public()` exist. `HealthModule`, `HealthController`, `GET /health`, `APP_VERSION` and the capability `health` are marked NEW.
- [x] 3. No conflict — this change is the only one that modifies "Env check at startup". Changes `261208-1520` and `261208-1522` add their own requirements to `back-config`.
- [x] 4. Decisions — HR1–HR4: requirement "Health route". HR4, HR6: `back-config` requirements. HR5: no requirement changes `GET /`.
- [x] 5. Tests — e2e tests and unit tests check all 9 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Health route" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1519` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — the public route has its reason (SEC-01.3, HR2). The body has no internal data (SEC-05.6). The rate limit exception has its reason (HR3).
- [x] 12. Helpers — no helper fits. The change adds no helper.
