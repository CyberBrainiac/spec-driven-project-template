# 261208-1518 — Graceful shutdown of the back app

Status: Implemented
Type: Feature
Depends on: none
Decisions: GS1–GS5 (`design.md` §1)

## Description

The host stops the back app with `SIGTERM` or `SIGINT`. The back app then refuses new requests, lets the running requests end, runs the shutdown hooks and stops.
Today the back app stops at once. Each deploy sends `SIGTERM` to the old version, so a running request, for example a save, loses its connection.

## What changes

- `configureApp()` turns on the shutdown hooks of NestJS for `SIGTERM` and `SIGINT` only (GS1).
- NEW provider `ShutdownLog` writes one log line when the stop starts and one when it ends (GS2).
- `openspec/project.md` §4 gets the rule: close a connection (database, queue) in `onApplicationShutdown()`, not in `onModuleDestroy()` (GS3).
- The back app has no shutdown time limit of its own. The host kills it after its grace period (GS4).
- The test controller `ProbeController` gets the route `GET /probe/slow` for the tests of the stop (GS5).

## Impact

| Area      | Items                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change. Test only: `GET /probe/slow` in `apps/back/test/helpers/probe.controller.ts`                                                                     |
| Files     | `apps/back/src/configure-app.ts`, NEW `apps/back/src/common/lifecycle/shutdown-log.ts`, `apps/back/src/app.module.ts`                                       |
| Tests     | NEW `apps/back/src/common/lifecycle/shutdown-log.spec.ts`, NEW `apps/back/test/graceful-shutdown.e2e-spec.ts`, `apps/back/test/helpers/probe.controller.ts` |
| Docs      | `openspec/project.md` §4 (registration steps)                                                                                                               |
| Database  | No change                                                                                                                                                   |
| Front app | No change                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 7 scenarios in the NEW capability `back-lifecycle`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `configureApp()`, `createTestApp()`, `ProbeController` and `app.module.ts` exist. `ShutdownLog`, `GET /probe/slow` and the capability `back-lifecycle` are marked NEW.
- [x] 3. No conflict — no other change modifies `configureApp()` behavior for signals. Changes `261208-1520` and `261208-1521` add other lines to `configureApp()`.
- [x] 4. Decisions — GS1 and GS5: requirement "Shutdown signals". GS2: "Shutdown log". GS3: "Order of the shutdown hooks" and a task. GS4: requirement "Running requests end before the stop".
- [x] 5. Tests — Vitest unit and e2e tests check all 7 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Graceful shutdown" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1518` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no new endpoint of the app. `GET /probe/slow` is test code only.
- [x] 12. Helpers — no helper fits. The change adds no helper.
