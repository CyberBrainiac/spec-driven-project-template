# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has `.github/workflows/ci.yml` and `pnpm-workspace.yaml`. The scenario gives their content.

## ADDED Requirements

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
