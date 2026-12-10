# security-checks

## Purpose

`pnpm security:check` finds code and config that break a security rule of `docs/security.md`. CI runs it with the tests, the build, the dependency audit and a secret scan.

Shared data of the examples:

For the requirements "Security checks of the code" to "Check command":

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- "The check table" is `261207-1144-security-static-checks/design.md` §2. Each row has a rule, a scope, a result, a bad example and a good example.
- The CLI scenarios run `node scripts/security-check.mjs` with the temporary folder as the working folder.

For the requirement "CI config checks":

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has `.github/workflows/ci.yml` and `pnpm-workspace.yaml`. The scenario gives their content.

For the requirement "Dependency update config":

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has `.github/workflows/ci.yml` and `pnpm-workspace.yaml` with `minimumReleaseAge: 1440`, and the files that the scenario gives.

For the requirements "Container image checks" and "Node.js version checks":

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has only the files that the scenario gives. For the requirement "Container image checks", it also has `.github/workflows/ci.yml`.
- A valid `FROM` line is `FROM node:26.14.0-slim@sha256:<64 hex characters> AS base`.

## Requirements

### Requirement: Security checks of the code

`runChecks()` SHALL give one finding for each match of a code check of the check table in a file of its scope. It SHALL give one error for each config check that fails. The finding SHALL have the rule ID, the file, the line and the text of the line. A check with the result `error` SHALL give an error, and a check with the result `review` SHALL give a review hit.

#### Scenario: Each check finds its bad example

- **GIVEN** a temporary folder with the bad example of one row in a file of its scope
- **WHEN** the test calls `runChecks()`
- **THEN** the result has one finding with the rule ID of the row, in the list of the result of the row
- **AND** the test repeats this for each row of the check table

#### Scenario: No check finds its good example

- **GIVEN** a temporary folder with the good example of each row in a file of its scope
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error and no review hit

#### Scenario: Each config check finds a wrong value

- **GIVEN** a temporary folder with these files: `pnpm-workspace.yaml` with `minimumReleaseAge: 60`, `package.json` with the dependency `"a": "latest"`, `.github/workflows/ci.yml` with `uses: actions/checkout@v4` and no `permissions:`, and `apps/back/package.json` with the script `"start": "nest start"`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.3`, `SEC-06.5`, `SEC-06.8` and `SEC-03.15`

#### Scenario: Test files are skipped

- **GIVEN** a temporary folder with `console.log(x)` in `apps/back/src/a.spec.ts` and in `apps/back/test/a.e2e-spec.ts`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no finding

### Requirement: Ignore comment

A finding SHALL be skipped when the line before it is `// security-check-ignore <rule>: <reason>` with the rule ID of the finding and a reason of 10 or more characters. An ignore comment with no reason SHALL give an error of the rule `SEC-00.4`.

#### Scenario: Ignore comment with a reason skips a line

- **GIVEN** `apps/back/src/a.ts` has `// security-check-ignore SEC-10.3: the stream is closed already` and then `try { s.close(); } catch {}`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no finding of `SEC-10.3`

#### Scenario: Ignore comment without a reason is an error

- **GIVEN** `apps/back/src/a.ts` has `// security-check-ignore SEC-10.3` and then `try { s.close(); } catch {}`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-00.4`

### Requirement: Check command

`node scripts/security-check.mjs` SHALL print each error as `ERROR <rule> <file>:<line> <text>` and each review hit as `REVIEW <rule> <file>:<line> <text>`. It SHALL exit with the code 1 when there is an error, and with the code 0 when there is none. The repository SHALL have no error.

#### Scenario: Error stops the check

- **GIVEN** the temporary folder has `eval(code)` in `apps/back/src/a.ts` on line 1
- **WHEN** the test runs the CLI
- **THEN** the output has `ERROR SEC-03.9 apps/back/src/a.ts:1`
- **AND** the exit code is 1

#### Scenario: Review hit does not stop the check

- **GIVEN** the temporary folder has only `Math.random()` in `apps/back/src/a.ts`
- **WHEN** the test runs the CLI
- **THEN** the output has `REVIEW SEC-07.4`
- **AND** the exit code is 0

#### Scenario: Repository passes the check

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the result has no error

### Requirement: CI config checks

When `.github/workflows/` exists, `runChecks()` SHALL give these errors:

| Rule     | Error when                                                   |
| -------- | ------------------------------------------------------------ |
| SEC-06.2 | A `pnpm install` in a workflow has no `--frozen-lockfile`.   |
| SEC-06.6 | No workflow runs `pnpm audit --audit-level high`.            |
| SEC-07.1 | No workflow runs `gitleaks`.                                 |
| SEC-06.4 | `pnpm-workspace.yaml` does not have `strictDepBuilds: true`. |

#### Scenario: Install without the lockfile is an error (SEC-06.2)

- **GIVEN** `ci.yml` has `run: pnpm install`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.2` with the line of `pnpm install`

#### Scenario: Missing audit is an error (SEC-06.6)

- **GIVEN** no workflow has `pnpm audit --audit-level high`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.6`

#### Scenario: Missing secret scan is an error (SEC-07.1)

- **GIVEN** no workflow has `gitleaks`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-07.1`

#### Scenario: Unreviewed install scripts are an error (SEC-06.4)

- **GIVEN** `pnpm-workspace.yaml` does not have `strictDepBuilds: true`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.4`

#### Scenario: CI workflow of the repository passes (SEC-06.8)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the repository has `.github/workflows/ci.yml`
- **AND** the result has no error of `SEC-06.2`, `SEC-06.4`, `SEC-06.6`, `SEC-06.8` or `SEC-07.1`

### Requirement: Dependency update config

When `.github/workflows/` exists, `runChecks()` SHALL give an error of `SEC-06.14` with the file `.github/dependabot.yml` when one of these is true:

- The file does not exist.
- No entry has `package-ecosystem: "npm"`.
- No entry has `package-ecosystem: "github-actions"`.
- An `npm` entry has no `default-days`, or its `default-days` is less than `minimumReleaseAge` divided by 1440, rounded up.

#### Scenario: Missing update config is an error (SEC-06.14)

- **GIVEN** the folder has no `.github/dependabot.yml`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14` with the file `.github/dependabot.yml`

#### Scenario: Missing npm updates are an error (SEC-06.14)

- **GIVEN** `.github/dependabot.yml` has only an entry with `package-ecosystem: "github-actions"`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14`

#### Scenario: Missing action updates are an error (SEC-06.14)

- **GIVEN** `.github/dependabot.yml` has only an entry with `package-ecosystem: "npm"` and `default-days: 3`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14`

#### Scenario: Short cooldown is an error (SEC-06.14)

- **GIVEN** `.github/dependabot.yml` has an `npm` entry with `default-days: 0` and a `github-actions` entry
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14`

#### Scenario: Update config of the repository passes (SEC-06.14)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the repository has `.github/dependabot.yml`
- **AND** the result has no error of `SEC-06.14`

### Requirement: Node.js version checks

When `.nvmrc` exists, `runChecks()` SHALL give an error of `SEC-06.13` for each of these places. N is the major version of `.nvmrc`. The Dockerfile rows are NEW in change `261208-1526`.

| Place              | Error when                                                                                                              | File of the error   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `.nvmrc`           | The text is not one exact version of three numbers, for example `26.14.0`.                                              | `.nvmrc`            |
| `engines.node`     | A `package.json` has `engines.node`, and it is not `>=N <N+1`.                                                          | That `package.json` |
| `@types/node`      | A `package.json` has `@types/node` in `dependencies` or `devDependencies`, and its first number is not N.               | That `package.json` |
| Dockerfile Node.js | A `FROM node:<tag>` line of a Dockerfile in `apps/*/` has a tag that does not start with the exact version of `.nvmrc`. | That Dockerfile     |
| Dockerfile pnpm    | A `pnpm@<version>` of a Dockerfile in `apps/*/` is not the version of `packageManager` in the root `package.json`.      | That Dockerfile     |

#### Scenario: Version range in .nvmrc is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `.nvmrc`

#### Scenario: Old engines range is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `package.json` has `"engines": { "node": ">=24 <25" }`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `package.json`

#### Scenario: Old Node.js types are an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `apps/back/package.json` has `"@types/node": "^24.0.0"` in `devDependencies`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/package.json`

#### Scenario: Matching Node.js versions pass (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `package.json` has `"engines": { "node": ">=26 <27" }`
- **AND** `apps/back/package.json` has `"@types/node": "^26.0.0"` in `devDependencies`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error of `SEC-06.13`

#### Scenario: No .nvmrc gives no version error (SEC-06.13)

- **GIVEN** the folder has no `.nvmrc`
- **AND** `package.json` has `"engines": { "node": ">=24 <25" }`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error of `SEC-06.13`

#### Scenario: Other Node.js version in a Dockerfile is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `apps/back/Dockerfile` has `FROM node:26.13.0-slim@sha256:<64 hex characters> AS base`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/Dockerfile`

#### Scenario: Other pnpm version in a Dockerfile is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`, and `package.json` has `"packageManager": "pnpm@10.28.0"`
- **AND** `apps/back/Dockerfile` has `RUN npm install -g pnpm@10.27.0`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/Dockerfile`

#### Scenario: Node.js version of the repository passes (SEC-06.13)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** `.nvmrc` of the repository has a Node.js 26 version
- **AND** the repository has `apps/back/Dockerfile` and `apps/front/Dockerfile`
- **AND** the result has no error of `SEC-06.13`

### Requirement: Container image checks

For each `Dockerfile` in `apps/*/`, `runChecks()` SHALL give these errors:

| Rule      | Error when                                                                                                           | File of the error        |
| --------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| SEC-05.11 | The last stage has no `USER` line, or its last `USER` is `root` or `0`.                                              | That Dockerfile          |
| SEC-06.15 | A `FROM` line with an image name has no `@sha256:` digest. A `FROM` of an earlier stage name is valid.               | That Dockerfile          |
| SEC-07.9  | `.dockerignore` does not exist, or it has no line `**/.env` or no line `**/.env.*`.                                  | `.dockerignore`          |
| SEC-06.14 | `.github/workflows/` exists, and `.github/dependabot.yml` has no `package-ecosystem: "docker"` entry for the folder. | `.github/dependabot.yml` |

#### Scenario: Root user in an image is an error (SEC-05.11)

- **GIVEN** `apps/back/Dockerfile` has a valid `FROM` line, a second stage `FROM base AS run` and no `USER` line after it
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-05.11` with the file `apps/back/Dockerfile`

#### Scenario: Base image without a digest is an error (SEC-06.15)

- **GIVEN** `apps/back/Dockerfile` has `FROM node:26.14.0-slim AS base`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.15` with the file `apps/back/Dockerfile`

#### Scenario: Env files in the build context are an error (SEC-07.9)

- **GIVEN** `apps/back/Dockerfile` exists
- **AND** the folder has no `.dockerignore`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-07.9` with the file `.dockerignore`

#### Scenario: Image without update config is an error (SEC-06.14)

- **GIVEN** `apps/back/Dockerfile` exists
- **AND** `.github/dependabot.yml` has entries for `npm` and `github-actions` only
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14` with the file `.github/dependabot.yml`

#### Scenario: Container images of the repository pass (SEC-05.11)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the result has no error of `SEC-05.11`, `SEC-06.14`, `SEC-06.15` or `SEC-07.9`
