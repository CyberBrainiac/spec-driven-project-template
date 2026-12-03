# Tasks — 261203-1042 Error screens

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/components/error-screen.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Error screen", "Error screen report". For "No second entry after a new render", use `rerender()` of Testing Library.
- [x] `apps/front/src/app/error.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Page error file".
- [x] `apps/front/src/app/global-error.spec.tsx` (NEW) — environment `node`. Requirement: "Root error file".
- [x] `apps/front/src/app/not-found.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Not found page".

When `next/link` needs the router of Next.js in a test, mock it with `vi.mock('next/link')` and a plain `<a>`.

Run the tests. They must fail for the expected reason: the 4 files do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/components/error-screen.tsx` (NEW) — `ErrorScreen`, `ErrorScreenProps` (EP3–EP5, `design.md` §2).
- [x] `apps/front/src/app/error.tsx` (NEW) — `ErrorPage` (EP1).
- [x] `apps/front/src/app/global-error.tsx` (NEW) — `GlobalError` (EP2).
- [x] `apps/front/src/app/not-found.tsx` (NEW) — `NotFound` (EP6).
- [x] `openspec/project.md` §3 — add the row `apps/front/src/components/` ("UI components that more than one page uses").
- [x] `openspec/project.md` §5 — add the row "Error screen of a route folder: `error.tsx` in the folder. It renders `ErrorScreen` of `@/components/error-screen`."
- [ ] At the archive (README §9): make `openspec/specs/front-error-ui/spec.md`. Purpose: the customer sees a short and safe message for each error, and a way to continue.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: the 4 test files did not load, because `error-screen.tsx`, `error.tsx`, `global-error.tsx` and `not-found.tsx` did not exist.

After the code: `pnpm --filter front test` passed (14 files, 88 tests), `pnpm build` and `pnpm lint` passed. `next/link` needed no mock in the tests. Manual check with `next start` and Chromium, with a temporary page that throws in the browser (not committed): the page showed the error screen and wrote `[boundary] TypeError: data.map is not a function on /crash-test`. "Try again" rendered the page again, and "Go to the home page" opened `/`. `/nope` returned `404` with "This page does not exist.".

Security review checklist (`docs/security/guide.md` §13): no route with data, input, dependency, secret or outbound request. The screens show no message or stack of an error (SEC-10.1).
