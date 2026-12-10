# Tasks — 261208-1524 Dependency update pull requests

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/security-check.test.mjs` — requirement "Dependency update config". The other CI tests filter their errors by rule, so they stay valid with no change.

Run `pnpm test:scripts`. Expected failures: the 4 error scenarios give no error, because the check of SEC-06.14 does not exist. "Update config of the repository passes" fails, because the file does not exist.

## 2. Code (step 5)

- [x] NEW `.github/dependabot.yml` — `version: 2` and the two entries of `design.md` §1 (DU1–DU6). Add a comment at the top with the change ID.
- [x] `scripts/security-check.mjs` — the check of SEC-06.14 in `checkConfig()` (DU7).
- [x] `docs/security.md` §6 — row SEC-06.14 (DU7). §11 — row SEC-06.14 with the folder `.github/dependabot.yml` and the result "error". §0.7 — row of change `261208-1524`: area "Dependency update pull requests", rules "SEC-06.14".
- [x] `README.md` — a short section "Dependency updates": Dependabot opens the pull requests each Monday, and CI checks them. The developer reads the changelog of a major version before the merge (SEC-06.11).
- [x] Push the commits. On GitHub, open Insights → Dependency graph → Dependabot, and check that Dependabot reads the file with no error. Dependabot reads `.github/dependabot.yml` only from the default branch (`main`), so do this check after the merge of `development` into `main`.
- [x] Ask the developer to turn on "Dependabot alerts" in Settings → Code security (`design.md` §2).
- [x] At the archive (README §9): add the requirement to `openspec/specs/security-checks/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

## 4. Results

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: the 5 scenarios of "Dependency update config" failed, because the check of SEC-06.14 and `.github/dependabot.yml` did not exist.
- Pass: `pnpm test:scripts` (35), `pnpm security:check` (0 errors, 9 review hits).
- 2026-12-08: `development` is merged into `main` (pull request #3), so `.github/dependabot.yml` is on the default branch.
- 2026-12-10: the GitHub API gives the Dependabot alerts of the repository, so the alerts are on. The API does not give the log of the version updates. The developer reads it in Insights → Dependency graph → Dependabot.
