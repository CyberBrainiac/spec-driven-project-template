# 261207-1139 — Back app: env variables check at startup

Status: Implemented
Type: Feature
Depends on: none
Decisions: EV1–EV5 (`design.md` §1)

## Description

The back app checks its env variables when it starts. It stops with a clear log line when a variable has a wrong value, and the line names the variable but never shows the value.
Today the back app reads `process.env` in many places with no check. A wrong value gives an error later, or a setting that is silently off.

## What changes

- NEW `parseEnv()` checks `PORT` and `CORS_ORIGIN` with a `zod` schema and gives the default values (EV1, EV2).
- `main.ts` and `configureApp()` use the values of `parseEnv()`. A wrong value stops the start through `handleStartupError()` (EV3).
- NEW `apps/back/.env.example` lists the names of the back env variables with no values (EV4).

## Impact

| Area             | Items                                                                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints        | No change                                                                                                                                                               |
| Files (back app) | NEW `apps/back/src/common/config/env.ts`, `apps/back/src/main.ts`, `apps/back/src/configure-app.ts`, NEW `apps/back/.env.example`, `apps/back/package.json` (NEW `zod`) |
| Tests            | NEW `apps/back/src/common/config/env.spec.ts`                                                                                                                           |
| Docs             | `openspec/project.md` §3 (row `common/config/`), §8 "Environment variables" (one line: the back app checks them at startup)                                             |
| Database         | No change                                                                                                                                                               |
| Front app        | No change                                                                                                                                                               |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 4 scenarios in `back-config`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `main.ts`, `configureApp()` and `handleStartupError()` exist. The new files and the package `zod` are marked NEW.
- [x] 3. No conflict — the `cors` requirement "Requests from the front app" keeps its default and its env variable. "Startup error" of `error-handling` already logs a thrown error of `bootstrap()` and stops with the code 1.
- [x] 4. Decisions — EV1–EV5 are each in one or more requirements or tasks.
- [x] 5. Tests — unit tests check all 4 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1139` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
