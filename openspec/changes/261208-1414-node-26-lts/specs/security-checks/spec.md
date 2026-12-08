# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has only the files that the scenario gives: `.nvmrc`, `package.json` and `apps/back/package.json`.

## ADDED Requirements

### Requirement: Node.js version checks

When `.nvmrc` exists, `runChecks()` SHALL give an error of `SEC-06.13` for each of these places. N is the major version of `.nvmrc`.

| Place          | Error when                                                                                                | File of the error   |
| -------------- | --------------------------------------------------------------------------------------------------------- | ------------------- |
| `.nvmrc`       | The text is not one exact version of three numbers, for example `26.14.0`.                                | `.nvmrc`            |
| `engines.node` | A `package.json` has `engines.node`, and it is not `>=N <N+1`.                                            | That `package.json` |
| `@types/node`  | A `package.json` has `@types/node` in `dependencies` or `devDependencies`, and its first number is not N. | That `package.json` |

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

#### Scenario: Node.js version of the repository passes (SEC-06.13)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** `.nvmrc` of the repository has a Node.js 26 version
- **AND** the result has no error of `SEC-06.13`
