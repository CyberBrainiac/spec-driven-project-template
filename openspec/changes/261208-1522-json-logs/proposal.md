# 261208-1522 — JSON logs of the back app

Status: Implemented
Type: Feature
Depends on: 261208-1521 (`requestId` of the `AppError`)
Decisions: JL1–JL7 (`design.md` §1)

## Description

The back app can write each log entry as one JSON object on one line. A log service can then filter the entries by field, for example all `500` errors of one route or one request ID. `LOG_FORMAT=json` turns it on.
Today each entry is a text line, and a log service must read it with a pattern. A change of the text breaks the pattern.

## What changes

- NEW env variable `LOG_FORMAT`: `text` (default) or `json` (JL1).
- `main.ts` gives NestJS the logger of NEW `createLogger()`. For `json`, it is the `ConsoleLogger` of NestJS with `json: true` (JL2).
- In the `json` format, `logError()` writes one entry with the fields of the `AppError`, not a text line (JL3, JL4).
- The `text` format does not change (JL5).
- The log of the front app does not change (JL6).
- An `EnvError` at startup stays a text line, because the format is not known yet (JL7).

## Impact

| Area      | Items                                                                                                                                                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                          |
| Files     | NEW `apps/back/src/common/logging/create-logger.ts`, `apps/back/src/main.ts`, `apps/back/src/common/errors/error-logger.ts`, `apps/back/src/common/environment.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example` |
| Tests     | NEW `apps/back/src/common/logging/create-logger.spec.ts`, `apps/back/src/common/errors/error-logger.spec.ts`, `apps/back/src/common/config/env.spec.ts`                                                                            |
| Docs      | `docs/backend-error-handling.md` (log format, §9 row "JSON log"), `openspec/project.md` §8 (env table), `docs/general-utility.md` if `isJsonLog()` is a helper row                                                                 |
| Database  | No change                                                                                                                                                                                                                          |
| Front app | No change                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — `back-logging`: 1 ADDED requirement with 2 scenarios. `error-handling`: 1 ADDED requirement with 4 scenarios. `back-config`: 1 ADDED requirement with 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `main.ts`, `logError()`, `ErrorLogger`, `isDevelopment()` of `environment.ts`, `parseEnv()` and `ConsoleLogger` of NestJS exist. `createLogger()`, `isJsonLog()`, `LOG_FORMAT` and the capability `back-logging` are marked NEW.
- [x] 3. No conflict — the requirements "Level of the error log" and "One line for one error" stay for the `text` format. The new requirement covers only the `json` format.
- [x] 4. Decisions — JL1: "Log format variable". JL2: "Log format". JL3, JL4: "JSON error log". JL5: the `text` requirements do not change. JL6, JL7: no requirement, a note in `docs/backend-error-handling.md`.
- [x] 5. Tests — unit tests check all 8 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Log format" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1522` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. The JSON entry keeps the safe fields of the text line only (SEC-10.6). The JSON encoding keeps a line break in a value, so a value cannot make a fake entry (SEC-03.10).
- [x] 12. Helpers — `isDevelopment()` of `docs/general-utility.md` is the pattern of the NEW `isJsonLog()`. The task adds its row.
