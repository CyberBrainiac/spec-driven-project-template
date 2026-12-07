# Tasks — 261207-1136 Back app: input validation and pagination

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/package.json` — add `class-validator` and `class-transformer` (SEC-06.1: check the names on npmjs.com). Run `pnpm install`. The probe controller needs them.
- [ ] `apps/back/test/helpers/test-app.ts` — `createTestApp(options?: { controllers?: Type[] })` adds the controllers to the test module (IV4).
- [ ] `apps/back/test/helpers/probe.controller.ts` (NEW) — `ProbeController` (`design.md` §2.2).
- [ ] `apps/back/test/input-validation.e2e-spec.ts` (NEW) — requirements "Known fields only", "Type of each input value", "Page size". Send the prototype body as a JSON text with `.set('Content-Type', 'application/json').send('...')`, so supertest does not change it.
- [ ] `apps/back/src/no-proto.spec.ts` (NEW) — requirement "No prototype accessor".

Run the tests. They must fail for the expected reason: no global pipe (the unknown field gets `201`, `take` is a text), and `__proto__` exists.

## 2. Code (step 5)

- [ ] `apps/back/src/common/dto/page-query.dto.ts` (NEW) — `PageQueryDto` (IV2).
- [ ] `apps/back/src/app.module.ts` — `APP_PIPE` with `ValidationPipe` (IV1).
- [ ] `apps/back/vitest.config.ts`, `apps/back/vitest.config.e2e.ts` — `test.execArgv: ['--disable-proto=delete']` (IV3).
- [ ] `apps/back/package.json` — `NODE_OPTIONS=--disable-proto=delete` in the scripts `dev`, `start`, `start:dev`, `start:debug`, `start:prod` (IV3).
- [ ] Run all back tests with the flag. When a test fails only because of the flag, stop and write the reason in `design.md` (SEC-03.15).
- [ ] `openspec/project.md` §4 — add the row "DTO: `apps/back/src/<name>/dto/<action>-<name>.dto.ts`" and the row "Page query: extend `PageQueryDto` of `apps/back/src/common/dto/`". Add one line under the table: "Body to Prisma and raw SQL: follow `261207-1136-back-input-validation/design.md` §3" (IV5, IV6).
- [ ] `openspec/README.md` §10 — add the term **DTO**: "A class that declares the fields of a body, a query or route parameters, with `class-validator` decorators. (NEW in change `261207-1136`)".
- [ ] At the archive (README §9): make `openspec/specs/input-validation/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
