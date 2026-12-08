# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has `.github/workflows/ci.yml` and `pnpm-workspace.yaml` with `minimumReleaseAge: 1440`, and the files that the scenario gives.

## ADDED Requirements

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
