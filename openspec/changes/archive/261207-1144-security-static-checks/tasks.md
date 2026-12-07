# Tasks — 261207-1144 Static and config security checks

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Use `describe` and `it` of `node:test`, and `node:assert/strict`.

- [x] `scripts/security-check.test.mjs` (NEW) — requirements "Security checks of the code", "Ignore comment", "Check command". Keep the rows of the check table as one array in the test, with the bad and the good example of each row. Make the temporary folders with `fs.mkdtemp()` in `os.tmpdir()`. Run the CLI with `child_process.execFile(process.execPath, [script], { cwd })`.

Run `node --test "scripts/*.test.mjs"`. The tests must fail for the expected reason: `security-check.mjs` does not exist.

## 2. Code (step 5)

- [x] `scripts/security-check.mjs` (NEW) — `runChecks()`, the checks of `design.md` §2, the ignore comment, the skip list and the CLI (SS1–SS6).
- [x] `package.json` (root) — the scripts `security:check` and `test:scripts` (SS6).
- [x] `pnpm-workspace.yaml` — `minimumReleaseAge: 1440` (SS7). Run `pnpm install` and check that it passes.
- [x] Run `pnpm security:check` on the repository. Fix each error, or add an ignore comment with a reason.
- [x] `docs/security.md` §11 — one line under the table: "The exact patterns are in `scripts/security-check.mjs`."
- [x] `openspec/project.md` §3 — add the row `scripts/` ("Repository scripts: `security-check.mjs`"). §8 — add the commands `pnpm security:check` and `pnpm test:scripts`.
- [x] `CLAUDE.md` "Commands" — add `pnpm security:check` and `pnpm test:scripts`.
- [x] `openspec/README.md` §10 — add **Finding** ("One match of a security check: rule ID, file, line and text. It is an error or a review hit. (NEW in change `261207-1144`)").
- [x] At the archive (README §9): make `openspec/specs/security-checks/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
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

Before the code: `node --test "scripts/*.test.mjs"` failed: `security-check.mjs` did not exist. `node --test scripts/` does not run on Node 22 (it takes a glob, not a folder), so `test:scripts` uses the glob (SS6).

After the code: `pnpm test:scripts` passed (9 tests). The first run of "Repository passes the check" found one error: `minimumReleaseAge` was missing (SS7). After it, `pnpm install` passed and `pnpm security:check` gives 0 errors and 8 review hits: the `@Public()` of `GET /`, `__proto__` in comments, and `'unsafe-inline'` / `'unsafe-eval'` in `csp.ts` (change `261207-1142`, CP9). The SEC-03.8 pattern skips `.exec(` of a `RegExp`, which gave a false hit. `pnpm build` and `pnpm lint` passed.

Security review checklist (`docs/security.md` §13): no route, input, secret or outbound request. No new dependency: the script uses only Node.
