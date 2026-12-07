# Tasks — 261207-1138 Back app: CSRF guards

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/helpers/cross-site.ts` (NEW) — `crossSite()` (CS5, `design.md` §2).
- [x] `apps/back/test/csrf.e2e-spec.ts` (NEW) — requirements "JSON body only", "Cross-site guard".

Run the tests. They must fail for the expected reason: the form body and the text body get `201` or `400` (not `415`), and the cross-site requests get `200` or `201` (not `403`).

## 2. Code (step 5)

- [x] `packages/shared/src/error-codes.ts`, `packages/shared/src/http-status-messages.ts` — `UNSUPPORTED_MEDIA_TYPE`, `CODE_BY_STATUS[415]` and the message of 415 (CS2).
- [x] `apps/back/src/common/csrf/json-body.guard.ts` (NEW) — `JsonBodyGuard` (CS1).
- [x] `apps/back/src/common/csrf/cross-site.guard.ts` (NEW) — `CrossSiteGuard` (CS3).
- [x] `apps/back/src/app.module.ts` — the guard order of CS4.
- [x] `openspec/project.md` §4 — registration steps: the guard order of CS4.
- [x] `openspec/README.md` §10 — add **Cross-site request** ("A request that the browser sends from a page of another site. The browser marks it with `Sec-Fetch-Site: cross-site`. (NEW in change `261207-1138`)").
- [x] At the archive (README §9): add the requirements to `openspec/specs/access-control/spec.md`.

## 3. Checks

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: 4 of 8 tests of `csrf.e2e-spec.ts` failed. The form body got `201` and the text body got `400` (not `415`). The cross-site `POST` got `201` and the cross-site `GET` got `200` (not `403`).

After the code: `pnpm --filter back test:e2e` passed (7 files, 35 tests). `pnpm --filter back test` passed (64 tests). `pnpm --filter front test`, `pnpm build` and `pnpm lint` passed.

Security review checklist (`docs/security.md` §13): no new route, query, dependency, secret or outbound request. A request that changes data needs JSON and passes the cross-site guard (SEC-01.10 to SEC-01.14). A native client with no `Sec-Fetch-Site` and a JSON body passes (SEC-04.6).
