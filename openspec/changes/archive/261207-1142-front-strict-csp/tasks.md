# Tasks — 261207-1142 Front app: strict CSP

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/package.json` — add `@playwright/test` to `devDependencies` (SEC-06.1: check the name on npmjs.com) and the script `"test:journey": "playwright test"`. Run `pnpm install`.
- [x] `apps/front/playwright.config.ts` (NEW) — `testDir: 'journey'`, `testMatch: '*.journey.ts'`, `webServer` of CP7, Chromium only. `PW_CHROMIUM_PATH` can give an installed Chromium. `.gitignore` skips `test-results/` and `playwright-report/`.
- [x] `apps/front/vitest.config.ts` — no change: it includes only `src/`, so Vitest does not run the journey tests.
- [x] `apps/front/src/lib/csp.spec.ts` (NEW) — requirement "Strict content security policy".
- [x] `apps/front/src/proxy.spec.ts` (NEW) — requirement "Nonce of each response". Change `CSP_MODE` with `vi.stubEnv()`.
- [x] `apps/front/src/app/api/csp-report/route.spec.ts` (NEW) — requirement "CSP violation log". Spy on `logger.warn`.
- [x] `apps/front/journey/csp.journey.ts` (NEW) — requirement "Browser blocks a script without the nonce" (CP8). Listen for `securitypolicyviolation` with `page.addInitScript()` before the page loads.

Run the tests. They must fail for the expected reason: `csp.ts`, `proxy.ts` and the route do not exist. The journey test fails: the inline script runs.

## 2. Code (step 5)

- [x] `apps/front/src/lib/csp.ts` (NEW) — `buildCsp()` (CP2, CP9, `design.md` §2.1).
- [x] `apps/front/src/proxy.ts` (NEW) — `proxy()` and `config` (CP3–CP5, `design.md` §2.2).
- [x] `apps/front/src/app/api/csp-report/route.ts` (NEW) — `POST` (CP6).
- [x] `apps/front/next.config.ts` — remove `cacheComponents` and `partialPrefetching` (CP1).
- [x] `apps/front/src/app/layout.tsx` — `await connection()` in `RootLayout`, which becomes `async` (CP1).
- [x] Run `pnpm --filter front build`. Check that the route table shows each page as dynamic.
- [x] `apps/front/.env.example` — add `CSP_MODE=report-only`.
- [x] `openspec/project.md` §2 — add the row "Journey tests: Playwright (`apps/front/playwright.config.ts`)". §3 — add the rows `apps/front/src/proxy.ts`, `apps/front/src/lib/csp.ts`, `apps/front/journey/`. §8 — add the command `pnpm --filter front test:journey` and the variable `CSP_MODE` (front, default `report-only`).
- [x] `openspec/README.md` §7 — add the row "Journey (browser) | Playwright (`apps/front/playwright.config.ts`) | `apps/front/journey/<name>.journey.ts`".
- [x] `CLAUDE.md` "Commands" — add `pnpm --filter front test:journey`.
- [x] `openspec/README.md` §10 — add **Nonce** ("A random value that the front app makes for each page response. The browser runs only the scripts with it. (NEW in change `261207-1142`)") and **Journey test** ("A test in a real browser with Playwright. (NEW in change `261207-1142`)").
- [x] At the archive (README §9): add the requirements to `openspec/specs/front-security/spec.md`.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: `csp.spec.ts`, `proxy.spec.ts` and `route.spec.ts` did not load, because `csp.ts`, `proxy.ts` and the route did not exist. The journey test "Injected inline script does not run" failed: `window.injected` was `true` (no CSP).

During the code, two findings changed the change files:

- `page.addScriptTag()` ran even with the enforced policy, because `'strict-dynamic'` trusts a script that a Playwright `evaluate` adds. The journey test now puts the script into the server HTML with `page.route()` (CP8).
- `next/image` on the home page writes `style="color:transparent"`, and the browser blocked it (`style-src-attr`). The policy now allows `style` attributes only (CP9).

After the code: `pnpm --filter front test` passed (24 files, 119 tests). `pnpm --filter front test:journey` passed (2 tests, Chromium, `CSP_MODE=enforce`). `pnpm build` shows `/`, `/_not-found` and `/api/csp-report` as dynamic, and the proxy. `pnpm lint` passed. `next dev` with `CSP_MODE=enforce`: the home page has no violation.

Security review checklist (`docs/security.md` §13): `POST /api/csp-report` is public by nature (the browser sends reports with no session). It changes no data, checks the type and the size (10 kB), and logs no query string (SEC-10.6). New dev dependency `@playwright/test` 1.65.2 (Microsoft) is needed for SEC-05.8 and locked (SEC-06.1).
