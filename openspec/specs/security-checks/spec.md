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
