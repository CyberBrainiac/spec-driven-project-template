# Design — 261207-1145 CI and supply chain

The rules are in [`docs/security.md`](../../../docs/security.md) §6 and SEC-07.1. This file gives the decisions (§1) and the shape of the workflow (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                             | Reason                                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI1 | One workflow `.github/workflows/ci.yml` runs on `push` and `pull_request` to `development` and `main`. The top level has `permissions: contents: read`. No job asks for more.                                                                                                                                                                                        | One place for all checks. A read-only token cannot change the repository when a step is hostile (SEC-06.8).                                                                                                                  |
| CI2 | Job `checks` (Ubuntu, Node 22): `pnpm install --frozen-lockfile`, `pnpm security:check`, `pnpm test:scripts`, `pnpm lint`, `pnpm --filter back test`, `pnpm --filter back test:e2e`, `pnpm --filter front test`, `pnpm build`, `pnpm audit --audit-level high`.                                                                                                      | The locked versions only (SEC-06.2). A high or critical hole blocks the merge (SEC-06.6). The cheap checks run first.                                                                                                        |
| CI3 | Job `journey` runs after `checks`: `pnpm install --frozen-lockfile`, `pnpm --filter front exec playwright install --with-deps chromium`, `pnpm --filter front test:journey`.                                                                                                                                                                                         | The CSP check needs a browser (SEC-05.8). A separate job keeps the fast checks fast.                                                                                                                                         |
| CI4 | Each `uses:` has a full commit SHA and the version as a comment, for example `actions/checkout@<40 hex> # v5.0.0`. The implementer reads the SHA of the latest release tag with `gh api repos/<owner>/<repo>/git/ref/tags/<tag>`.                                                                                                                                    | A tag can move to new code. A SHA cannot (SEC-06.8). The comment tells the reviewer the version.                                                                                                                             |
| CI5 | Job `secrets` checks out the full history (`fetch-depth: 0`), downloads one fixed `gitleaks` release for Linux x64, checks its SHA-256 against a value in the workflow, and runs `gitleaks git --redact --exit-code 1`.                                                                                                                                              | GitHub secret scanning of private repositories is a paid feature. The `gitleaks` binary is free and needs no license. The fixed hash stops a changed download (SEC-07.1).                                                    |
| CI6 | `pnpm-workspace.yaml` gets `strictDepBuilds: true`. `scripts/security-check.mjs` gets 4 config checks, which run only when `.github/workflows/` exists: SEC-06.2 (each `pnpm install` in a workflow has `--frozen-lockfile`), SEC-06.6 (a workflow runs `pnpm audit --audit-level high`), SEC-07.1 (a workflow runs `gitleaks`), SEC-06.4 (`strictDepBuilds: true`). | With `strictDepBuilds`, `pnpm install` fails when a new package has an install script that is not in `onlyBuiltDependencies` or `ignoredBuiltDependencies` (SEC-06.4). The checks stop a later edit from turning a step off. |
| CI7 | The branch rules of `main` and `development` need a pull request and the passing jobs `checks`, `journey` and `secrets`. The developer sets them in the GitHub settings of the repository, and turns on 2FA or a passkey for GitHub and npm.                                                                                                                         | Only an owner can change these settings (SEC-06.9).                                                                                                                                                                          |

## 2. Workflow shape

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [development, main]
  pull_request:
    branches: [development, main]
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # vX
      - uses: pnpm/action-setup@<sha> # vX
      - uses: actions/setup-node@<sha> # vX
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm security:check
      - run: pnpm test:scripts
      - run: pnpm lint
      - run: pnpm --filter back test
      - run: pnpm --filter back test:e2e
      - run: pnpm --filter front test
      - run: pnpm build
      - run: pnpm audit --audit-level high
  journey:
    needs: checks
    runs-on: ubuntu-latest
    steps:
      # checkout, pnpm, node, install as in `checks`
      - run: pnpm --filter @repo/shared build
      - run: pnpm --filter front exec playwright install --with-deps chromium
      - run: pnpm --filter front test:journey
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # vX
        with:
          fetch-depth: 0
      - run: |
          curl -sSfL -o gitleaks.tar.gz "https://github.com/gitleaks/gitleaks/releases/download/v<version>/gitleaks_<version>_linux_x64.tar.gz"
          echo "<sha256>  gitleaks.tar.gz" | sha256sum -c -
          tar -xzf gitleaks.tar.gz gitleaks
          ./gitleaks git --redact --exit-code 1
```
