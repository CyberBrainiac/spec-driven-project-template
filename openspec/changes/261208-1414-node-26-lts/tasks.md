# Tasks — 261208-1414 Node.js 26 LTS

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `scripts/security-check.test.mjs` — requirement "Node.js version checks".

Run `pnpm test:scripts`. These 4 tests must fail for the expected reason:

- The 3 error scenarios fail, because the check of SEC-06.13 does not exist.
- "Node.js version of the repository passes (SEC-06.13)" fails, because `.nvmrc` has a Node.js 24 version.

The 2 scenarios with no error pass before the code.

## 2. Code (step 5)

- [ ] On the computer, find the latest 26.x on https://nodejs.org/en/about/previous-releases. Install it with `fnm install <version>`.
- [ ] `.nvmrc` — the exact version (NV1).
- [ ] `package.json`, `apps/back/package.json`, `apps/front/package.json` — `engines.node` `>=26 <27` (NV1).
- [ ] `apps/back/package.json`, `apps/front/package.json` — `@types/node` `^26` (NV1).
- [ ] Run `pnpm install` with Node.js 26. Check the lockfile diff for new packages (SEC-06.11).
- [ ] `scripts/security-check.mjs` — the check of SEC-06.13 in `checkConfig()` (NV5, `design.md` §2).
- [ ] `docs/security.md` §6 — the rows of SEC-06.12 (NV4) and SEC-06.13 (NV5).
- [ ] `docs/security.md` §11 — the row of SEC-06.13 with the folder "`.nvmrc`, each `package.json`" and the result "error". The check finds an `.nvmrc` that is not an exact version, or another major version in `engines.node` or `@types/node`.
- [ ] `docs/security.md` §0.7 — the row of change `261208-1414`: area "Node.js runtime", rules "SEC-06.12, SEC-06.13".
- [ ] `README.md` "Setup & Installation" — "Node.js 26 LTS (the exact version is in `.nvmrc`)" with fnm (NV6). Give the fnm line for the PowerShell profile, with no `--corepack-enabled`.
- [ ] `README.md` "Setup & Installation" — "pnpm 10 (the standalone installer of https://pnpm.io/installation, or `npm install -g pnpm@10`)" (NV3).
- [ ] `docs/claude-code-tools-setup.md` — "Node.js 26" in the first paragraph and in §0 (NV6).
- [ ] `docs/claude-code-tools-setup.md` — one note next to the `npm install -g` line (NV6). fnm keeps the global packages of each Node.js version apart. Run the line again after a version change.
- [ ] `openspec/project.md` §2 — the row "Runtime": "Node.js 26 LTS, exact version in `.nvmrc` (CI reads it), `engines.node` `>=26 <27`" (NV6).
- [ ] On the computer, remove `--corepack-enabled` from the fnm line of the PowerShell 5.1 profile and the PowerShell 7 profile.
- [ ] Push the commits. Check that the jobs `checks`, `journey` and `secrets` pass on GitHub with Node.js 26 (NV2).
- [ ] Run the review checklist of `docs/security.md` §13 (SEC-00.4).
- [ ] At the archive (README §9): add the requirement to `openspec/specs/security-checks/spec.md`.

## 3. Checks

Run them with Node.js 26.

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

```bash
pnpm helpers:check
```

```bash
pnpm lint
```

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm audit --audit-level high
```

## 4. Results

Not run yet.
