# Tasks — 261207-1427 Helper index check

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `packages/shared` test runner (HC5) — add `vitest` `^4.1.2` to `devDependencies` and the script `"test": "vitest run"`. Add `vitest.config.ts`, `tsconfig.build.json`, and `types: ["vitest/globals"]` in `tsconfig.json`. Point the scripts `build` and `dev` to `tsconfig.build.json`. Run `pnpm install`.
- [ ] `packages/shared/src/utils/url.spec.ts` — move `apps/front/src/lib/safe-content/safe-url.spec.ts` here with no change of the `describe` and `it` names. Import from `./url.js` (HC6).
- [ ] `packages/shared/src/utils/object.spec.ts` (NEW) — requirement "Prototype key search" of the `input-validation` delta (HC6).
- [ ] `scripts/helpers-check.test.mjs` (NEW) — requirements "Rows of the helper index", "Rules of shared helpers", "Helpers check command". Use `describe` and `it` of `node:test`, and `node:assert/strict`. Make the temporary folders with `fs.mkdtemp()` in `os.tmpdir()`. Run the CLI with `child_process.execFile(process.execPath, [script], { cwd })`.

Run `pnpm test:scripts`. The tests must fail for the expected reason: `helpers-check.mjs` does not exist.
Run `pnpm --filter @repo/shared test`. It passes: the tests check code that exists (changes `261207-1136`, `261207-1143`).

## 2. Code (step 5)

- [ ] `scripts/helpers-check.mjs` (NEW) — `runHelpersCheck()`, the rules and patterns of `design.md` §2, and the CLI (HC1–HC4).
- [ ] `package.json` (root) — the script `helpers:check` (HC7).
- [ ] `.github/workflows/ci.yml` — in the job `checks`, after `pnpm security:check`, add `pnpm helpers:check` and `pnpm --filter @repo/shared test` (HC7).
- [ ] Run `pnpm helpers:check` on the repository. Fix each error.
- [ ] `docs/general-utility.md` §1 — in rule 4, add "write its unit test next to it". Add a line under the rules: "`pnpm helpers:check` checks the rows and the helpers of `packages/shared/src/utils/`. CI runs it."
- [ ] `openspec/project.md` §2 — row "Shared unit tests": Vitest 4 (`packages/shared/vitest.config.ts`). §3 — the row `scripts/` gets `helpers-check.mjs` (`pnpm helpers:check`). §3 "Shared package" — add "The unit test of a helper is next to it: `src/utils/<topic>.spec.ts`. The build (`tsconfig.build.json`) skips it." §7 — add the same rule. §8 — add the commands `pnpm helpers:check` and `pnpm --filter @repo/shared test`.
- [ ] `openspec/README.md` §7 — add the row "Shared package (`packages/shared/src`) | Vitest, environment `node` (`packages/shared/vitest.config.ts`) | Next to the code: `<topic>.spec.ts`". §10 — add **Helper** ("A small function that knows no feature, for example `safeHttpUrl()`. `docs/general-utility.md` lists each helper in a row. (NEW in change `261207-1427`)").
- [ ] `CLAUDE.md` "Commands" — add `pnpm helpers:check` and `pnpm --filter @repo/shared test`.
- [ ] At the archive (README §9): make `openspec/specs/helper-index/spec.md`. Add the requirement "Prototype key search" to `openspec/specs/input-validation/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm helpers:check
```

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter front test
```

```bash
pnpm security:check
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Not run yet.
