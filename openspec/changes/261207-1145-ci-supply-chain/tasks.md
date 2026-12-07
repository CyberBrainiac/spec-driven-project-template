# Tasks — 261207-1145 CI and supply chain

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `scripts/security-check.test.mjs` — requirement "CI config checks".

Run `node --test scripts/`. The tests must fail for the expected reason: the 4 checks do not exist, and the repository has no `ci.yml`.

## 2. Code (step 5)

- [ ] `pnpm-workspace.yaml` — `strictDepBuilds: true` (CI5). Run `pnpm install`. When it fails, add each package with an install script to `ignoredBuiltDependencies`, or to `onlyBuiltDependencies` with a reason in the commit message (SEC-06.4).
- [ ] `scripts/security-check.mjs` — the 4 config checks of CI6.
- [ ] `.github/workflows/ci.yml` (NEW) — the workflow of `design.md` §2 (CI1–CI5). Get each action SHA from the latest release tag (CI4). Get the `gitleaks` SHA-256 from the checksums file of its release.
- [ ] Run `pnpm audit --audit-level high` on the computer. When it fails, update the package, or write the reason in `design.md` before the merge.
- [ ] Run `gitleaks git --redact` on the computer, or check the first CI run. When it finds a secret, rotate the secret first, then remove it.
- [ ] Push the branch. Check that the 3 jobs pass on GitHub.
- [ ] `openspec/project.md` §8 — add one line: "CI: `.github/workflows/ci.yml` runs the security check, the lint, the tests, the build, `pnpm audit` and `gitleaks` for each push and pull request to `development` and `main`."
- [ ] `README.md` — one line in the setup part about CI.
- [ ] Ask the developer to set the branch rules and 2FA (CI7). This is a manual step on GitHub.
- [ ] At the archive (README §9): add the requirement to `openspec/specs/security-checks/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

```bash
pnpm install --frozen-lockfile
```

## 4. Results

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code, and the link of the first green CI run. Then the security review checklist (`docs/security.md` §13).>
