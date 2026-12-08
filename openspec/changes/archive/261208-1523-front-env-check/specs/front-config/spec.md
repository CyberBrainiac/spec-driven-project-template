# Delta for front-config

Shared data of the examples:

- The unit test calls `parseFrontEnv(source, phase)` with a plain object as `source`.
- `build`, `dev` and `start` are the phase constants `PHASE_PRODUCTION_BUILD`, `PHASE_DEVELOPMENT_SERVER` and `PHASE_PRODUCTION_SERVER` of `next/constants`.

## ADDED Requirements

### Requirement: Env check of the front app

`parseFrontEnv()` SHALL check `NEXT_PUBLIC_API_URL` and `CSP_MODE`. A wrong value SHALL throw a `FrontEnvError`. Its message SHALL name each wrong variable and SHALL NOT have its value.

| Variable              | Valid value                                                           | Missing value                                                      |
| --------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_URL` | An `http` or `https` URL with no query, no hash and no `/` at the end | `build`: error. `dev`: `http://localhost:3000`. `start`: accepted. |
| `CSP_MODE`            | `enforce` or `report-only`                                            | `report-only` in each phase                                        |

#### Scenario: Build without the API URL stops (SEC-07.3)

- **WHEN** `parseFrontEnv({}, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_PUBLIC_API_URL`

#### Scenario: Dev server gets the defaults

- **WHEN** `parseFrontEnv({}, dev)` runs
- **THEN** the result is `{ NEXT_PUBLIC_API_URL: 'http://localhost:3000', CSP_MODE: 'report-only' }`

#### Scenario: Valid values pass

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'https://api.example/v1', CSP_MODE: 'enforce' }, build)` runs
- **THEN** the result is `{ NEXT_PUBLIC_API_URL: 'https://api.example/v1', CSP_MODE: 'enforce' }`

#### Scenario: Wrong API URL stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'localhost:3000' }, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_PUBLIC_API_URL`

#### Scenario: Wrong CSP mode stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ CSP_MODE: 'enforced' }, start)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `CSP_MODE`
- **AND** the message does not have `enforced`

#### Scenario: Start without the API URL passes

- **WHEN** `parseFrontEnv({}, start)` runs
- **THEN** it does not throw
- **AND** the result has `CSP_MODE: 'report-only'`

### Requirement: Env check of each command

`next.config.ts` SHALL call `parseFrontEnv()` with `process.env` and the phase of the command, so a wrong value stops `next build`, `next dev` and `next start`.

#### Scenario: Config of the build checks the env (SEC-07.3)

- **GIVEN** `NEXT_PUBLIC_API_URL` is not set
- **WHEN** the test calls the default export of `next.config.ts` with `build`
- **THEN** it throws a `FrontEnvError`
