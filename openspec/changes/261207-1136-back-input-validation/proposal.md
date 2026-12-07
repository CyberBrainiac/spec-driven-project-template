# 261207-1136 — Back app: input validation and pagination

Status: Implemented
Type: Feature
Depends on: 261207-1135 (the test helper `createTestApp()`)
Decisions: IV1–IV7 (`design.md` §1)

## Description

The back app checks each body, query and route parameter against a DTO class before the handler runs. It refuses unknown fields, values of a wrong type and a page size over 100 with `400`.
Today the back app has no validation pipe. A feature module would get the raw request body, also keys such as `__proto__`.

## What changes

- NEW global `AppValidationPipe` (`APP_PIPE`): a `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and `transform` that also refuses the keys `__proto__`, `constructor` and `prototype` (IV1, IV7).
- NEW `PageQueryDto` with `take` (1 to 100, default 20) and `skip` (0 or more, default 0) for each list endpoint (IV2).
- The back app and its tests run with `--disable-proto=delete` (IV3).
- NEW test-only `ProbeController` checks the pipe with no feature route (IV4).
- `openspec/project.md` §4 gets the DTO part of a back module and the patterns of `design.md` §3 (IV5, IV6).

## Impact

| Area             | Items                                                                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints        | Each endpoint with a DTO: `400` with `VALIDATION_FAILED` for an unknown field or a wrong type.                                                                                                                                                                                           |
| Files (back app) | `apps/back/src/app.module.ts`, NEW `apps/back/src/common/dto/page-query.dto.ts`, NEW `apps/back/src/common/pipes/app-validation.pipe.ts`, `apps/back/package.json` (NEW `class-validator`, `class-transformer`; scripts), `apps/back/vitest.config.ts`, `apps/back/vitest.config.e2e.ts` |
| Tests            | NEW `apps/back/test/input-validation.e2e-spec.ts`, NEW `apps/back/test/helpers/probe.controller.ts`, NEW `apps/back/src/no-proto.spec.ts`, `apps/back/test/helpers/test-app.ts`                                                                                                          |
| Files (shared)   | NEW `packages/shared/src/utils/object.ts` (`findPrototypeKey()`)                                                                                                                                                                                                                         |
| Docs             | `openspec/project.md` §4 (DTO row, patterns), `docs/general-utility.md` (row `findPrototypeKey()`)                                                                                                                                                                                       |
| Database         | No change                                                                                                                                                                                                                                                                                |
| Front app        | No change. The API layer already shows `VALIDATION_FAILED` (change `261201-1412`).                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 8 scenarios in `input-validation`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `AppModule`, `createTestApp()` (change `261207-1135`), `VALIDATION_FAILED` and the requirement "Validation messages" of `error-handling` exist. The new files and packages are marked NEW.
- [x] 3. No conflict — "Validation messages" of `error-handling` already turns the message list of a `400` into `details.validation`. This change uses it with no change.
- [x] 4. Decisions — IV1–IV7 are each in one or more requirements or tasks.
- [x] 5. Tests — `http` and unit tests check all 8 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: DTO.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1136` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no product endpoint. `ProbeController` exists only in the tests. Each scenario has its rule ID (SEC-00.3).
- [x] 12. Helpers — no listed helper fits. The new helper `findPrototypeKey()` has its row in `docs/general-utility.md`.
