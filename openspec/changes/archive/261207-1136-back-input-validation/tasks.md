# Tasks — 261207-1136 Back app: input validation and pagination

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/package.json` — add `class-validator` and `class-transformer` (SEC-06.1: check the names on npmjs.com). Run `pnpm install`. The probe controller needs them.
- [x] `apps/back/test/helpers/test-app.ts` — `createTestApp(options?: { controllers?: Type[] })` adds the controllers to the test module (IV4).
- [x] `apps/back/test/helpers/probe.controller.ts` (NEW) — `ProbeController` (`design.md` §2.2).
- [x] `apps/back/test/input-validation.e2e-spec.ts` (NEW) — requirements "Known fields only", "Type of each input value", "Page size". Send the prototype body as a JSON text with `.set('Content-Type', 'application/json').send('...')`, so supertest does not change it.
- [x] `apps/back/src/no-proto.spec.ts` (NEW) — requirement "No prototype accessor".

Run the tests. They must fail for the expected reason: no global pipe (the unknown field gets `201`, `take` is a text), and `__proto__` exists.

## 2. Code (step 5)

- [x] `apps/back/src/common/dto/page-query.dto.ts` (NEW) — `PageQueryDto` (IV2).
- [x] `apps/back/src/common/pipes/app-validation.pipe.ts` (NEW) — `AppValidationPipe` (IV1, IV7).
- [x] `packages/shared/src/utils/object.ts` (NEW) — `findPrototypeKey()`, and its row in `docs/general-utility.md` §4.4 (IV7).
- [x] `apps/back/src/app.module.ts` — `APP_PIPE` with `AppValidationPipe` (IV1).
- [x] `apps/back/vitest.config.ts`, `apps/back/vitest.config.e2e.ts` — `test.execArgv: ['--disable-proto=delete']` (IV3).
- [x] `apps/back/package.json` — `NODE_OPTIONS=--disable-proto=delete` in the scripts `dev`, `start`, `start:dev`, `start:debug`, `start:prod` (IV3).
- [x] Run all back tests with the flag. When a test fails only because of the flag, stop and write the reason in `design.md` (SEC-03.15).
- [x] `openspec/project.md` §4 — add the row "DTO: `apps/back/src/<name>/dto/<action>-<name>.dto.ts`" and the row "Page query: extend `PageQueryDto` of `apps/back/src/common/dto/`". Add one line under the table: "Body to Prisma and raw SQL: follow `261207-1136-back-input-validation/design.md` §3" (IV5, IV6).
- [x] `openspec/README.md` §10 — add the term **DTO**: "A class that declares the fields of a body, a query or route parameters, with `class-validator` decorators. (NEW in change `261207-1136`)".
- [x] At the archive (README §9): make `openspec/specs/input-validation/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: 6 of 7 tests of `input-validation.e2e-spec.ts` failed. The unknown field and the prototype key got `201`, the object, the array and `take=10000` got `200`, and the default query had no `take` and `skip`. `no-proto.spec.ts` failed: `Object.prototype` had `__proto__`.

With only `ValidationPipe`, "Prototype key in a body is rejected (SEC-03.12)" still got `201`: `class-transformer` drops the key `__proto__` with no error. IV7 adds `AppValidationPipe`, which refuses the key first.

After the code: `pnpm --filter back test` passed (60 tests) with `--disable-proto=delete`. No test failed because of the flag. `pnpm --filter back test:e2e` passed (5 files, 19 tests). `pnpm --filter front test`, `pnpm build` and `pnpm lint` passed.

Security review checklist (`docs/security.md` §13): no product route. `ProbeController` is only in `apps/back/test/`, so it is not in the build. New dependencies `class-validator` 0.15.1 and `class-transformer` 0.5.1 (typestack, the packages that NestJS documents) are needed and locked (SEC-06.1). No outside value is an object key (SEC-03.12).
