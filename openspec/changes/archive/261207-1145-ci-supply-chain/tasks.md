# Tasks — 261207-1145 CI and supply chain

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/security-check.test.mjs` — requirement "CI config checks".

Run `pnpm test:scripts`. The tests must fail for the expected reason: the 4 checks do not exist, and the repository has no `ci.yml`.

## 2. Code (step 5)

- [x] `pnpm-workspace.yaml` — `strictDepBuilds: true` (CI5). Run `pnpm install`. When it fails, add each package with an install script to `ignoredBuiltDependencies`, or to `onlyBuiltDependencies` with a reason in the commit message (SEC-06.4).
- [x] `scripts/security-check.mjs` — the 4 config checks of CI6.
- [x] `.github/workflows/ci.yml` (NEW) — the workflow of `design.md` §2 (CI1–CI5). Get each action SHA from the latest release tag (CI4). Get the `gitleaks` SHA-256 from the checksums file of its release.
- [x] Run `pnpm audit --audit-level high` on the computer. When it fails, update the package, or write the reason in `design.md` before the merge.
- [x] Run `gitleaks git --redact` on the computer, or check the first CI run. When it finds a secret, rotate the secret first, then remove it.
- [x] Push the branch. Check that the 3 jobs pass on GitHub (see the results).
- [x] `openspec/project.md` §8 — add one line: "CI: `.github/workflows/ci.yml` runs the security check, the lint, the tests, the build, `pnpm audit` and `gitleaks` for each push and pull request to `development` and `main`."
- [x] `README.md` — one line in the setup part about CI.
- [x] Ask the developer to set the branch rules and 2FA (CI7). The developer decided: this template repository has no branch rules. Each real app made from it sets them (SEC-06.9).
- [x] At the archive (README §9): add the requirement to `openspec/specs/security-checks/spec.md`.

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

Before the code: the 5 new tests of `scripts/security-check.test.mjs` failed: the 4 checks did not exist, and the repository had no `ci.yml`.

After the code: `pnpm test:scripts` passed (14 tests). `pnpm security:check` gives 0 errors. A clean `pnpm install --frozen-lockfile` with `strictDepBuilds: true` passed: no package needs a new entry. The action SHAs come from the release tags (`git ls-remote`): `actions/checkout` v7.0.1, `pnpm/action-setup` v6.1.1, `actions/setup-node` v7.2.0. `gitleaks` 8.30.1 with the SHA-256 of its checksums file found no leak in the 95 commits.

`pnpm audit --audit-level high` failed first: `cross-spawn` 7.0.x (through `eslint`, 1 critical, 2 high) and `minimatch` 11.0.5 (through `@nestjs/cli` and `@typescript-eslint`, 1 high). `@nestjs/cli` went to 12.0.15, and `pnpm update --depth Infinity cross-spawn minimatch` updated the lockfile. Now 1 low hole is left (`minimatch` 11.0.9 in `@nestjs/cli`, dev only). After the update, all back, front, script and journey tests, `pnpm build` and `pnpm lint` passed. The journey job builds `@repo/shared` first, because the front build reads its `dist/`.

First CI run on `development` (commit `2df4a0a`): the jobs `checks`, `journey` and `secrets` passed, https://github.com/CyberBrainiac/spec-driven-project-template/actions/runs/47816866158.

Security review checklist (`docs/security.md` §13): no route, input or secret. The workflow token is read-only. Each action has a commit SHA, and the `gitleaks` download has a fixed hash (SEC-06.8, SEC-07.1).
