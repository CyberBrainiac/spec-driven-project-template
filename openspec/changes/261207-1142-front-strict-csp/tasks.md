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

- [ ] `apps/front/src/lib/csp.ts` (NEW) — `buildCsp()` (CP2, `design.md` §2.1).
- [ ] `apps/front/src/proxy.ts` (NEW) — `proxy()` and `config` (CP3–CP5, `design.md` §2.2).
- [ ] `apps/front/src/app/api/csp-report/route.ts` (NEW) — `POST` (CP6).
- [ ] `apps/front/next.config.ts` — remove `cacheComponents` and `partialPrefetching` (CP1).
- [ ] `apps/front/src/app/layout.tsx` — `await connection()` in `RootLayout`, which becomes `async` (CP1).
- [ ] Run `pnpm --filter front build`. Check that the route table shows each page as dynamic.
- [ ] `apps/front/.env.example` — add `CSP_MODE=report-only`.
- [ ] `openspec/project.md` §2 — add the row "Journey tests: Playwright (`apps/front/playwright.config.ts`)". §3 — add the rows `apps/front/src/proxy.ts`, `apps/front/src/lib/csp.ts`, `apps/front/journey/`. §8 — add the command `pnpm --filter front test:journey` and the variable `CSP_MODE` (front, default `report-only`).
- [ ] `openspec/README.md` §7 — add the row "Journey (browser) | Playwright (`apps/front/playwright.config.ts`) | `apps/front/journey/<name>.journey.ts`".
- [ ] `CLAUDE.md` "Commands" — add `pnpm --filter front test:journey`.
- [ ] `openspec/README.md` §10 — add **Nonce** ("A random value that the front app makes for each page response. The browser runs only the scripts with it. (NEW in change `261207-1142`)") and **Journey test** ("A test in a real browser with Playwright. (NEW in change `261207-1142`)").
- [ ] At the archive (README §9): add the requirements to `openspec/specs/front-security/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
