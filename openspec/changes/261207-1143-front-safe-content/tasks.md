# Tasks — 261207-1143 Front app: outside HTML, links and redirects

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/package.json` — add `isomorphic-dompurify` (SEC-06.1: check the name on npmjs.com). Run `pnpm install`.
- [x] `apps/front/src/lib/safe-content/sanitize-html.spec.ts` (NEW) — requirement "Sanitized outside HTML". Check the result with a DOM parser (`// @vitest-environment jsdom`), not with a text compare, except in the first scenario.
- [x] `apps/front/src/lib/safe-content/safe-url.spec.ts` (NEW) — requirements "Safe outside link", "Safe redirect target". It imports the functions from `@repo/shared` (SC6).
- [x] `apps/front/src/components/safe-html.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement "Safe HTML component".

Run the tests. They must fail for the expected reason: the files of `safe-content/` and `safe-html.tsx` do not exist.

## 2. Code (step 5)

- [ ] `packages/shared/src/utils/url.ts` (NEW) — `safeHttpUrl()`, `safeRedirectPath()`, exported from `packages/shared/src/index.ts` (SC4–SC6, `design.md` §2).
- [ ] `apps/front/src/lib/safe-content/sanitize-html.ts` (NEW) — `sanitizeHtml()` (SC1, SC2).
- [ ] `apps/front/src/lib/safe-content/index.ts` (NEW) — exports `sanitizeHtml()`.
- [ ] `docs/general-utility.md` — rows of `sanitizeHtml()`, `safeHttpUrl()` and `safeRedirectPath()` (SC6).
- [ ] `apps/front/src/components/safe-html.tsx` (NEW) — `SafeHtml` (SC3).
- [ ] Run `pnpm --filter front build`. Check that `isomorphic-dompurify` works in a Server Component (a temporary page, not committed).
- [ ] `openspec/project.md` §3 — add the row `apps/front/src/lib/safe-content/` ("Helpers for outside data: `sanitizeHtml()`, `safeHttpUrl()`, `safeRedirectPath()`"). §6 — add the row "Outside data: show text as React text, HTML only with `SafeHtml`, a link only after `safeHttpUrl()`, a redirect target only after `safeRedirectPath()`".
- [ ] `openspec/README.md` §10 — add **Outside data** ("Data that does not come from the code of this repository: request input, pages and APIs of job platforms. (NEW in change `261207-1143`)").
- [ ] At the archive (README §9): add the requirements to `openspec/specs/front-security/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
