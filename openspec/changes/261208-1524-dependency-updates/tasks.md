# Tasks — 261208-1524 Dependency update pull requests

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `scripts/security-check.test.mjs` — requirement "Dependency update config". Add `.github/dependabot.yml` to the temporary folders of the other CI tests, so that they stay valid.

Run `pnpm test:scripts`. Expected failures: the 4 error scenarios give no error, because the check of SEC-06.14 does not exist. "Update config of the repository passes" fails, because the file does not exist.

## 2. Code (step 5)

- [ ] NEW `.github/dependabot.yml` — `version: 2` and the two entries of `design.md` §1 (DU1–DU6). Add a comment at the top with the change ID.
- [ ] `scripts/security-check.mjs` — the check of SEC-06.14 in `checkConfig()` (DU7).
- [ ] `docs/security.md` §6 — row SEC-06.14 (DU7). §11 — row SEC-06.14 with the folder `.github/dependabot.yml` and the result "error". §0.7 — row of change `261208-1524`: area "Dependency update pull requests", rules "SEC-06.14".
- [ ] `README.md` — a short section "Dependency updates": Dependabot opens the pull requests each Monday, and CI checks them. The developer reads the changelog of a major version before the merge (SEC-06.11).
- [ ] Push the commits. On GitHub, open Insights → Dependency graph → Dependabot, and check that Dependabot reads the file with no error.
- [ ] Ask the developer to turn on "Dependabot alerts" in Settings → Code security (`design.md` §2).
- [ ] At the archive (README §9): add the requirement to `openspec/specs/security-checks/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

## 4. Results

Not run yet.
