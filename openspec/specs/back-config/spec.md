# back-config

## Purpose

The back app checks its env variables when it starts.

Shared data of the examples:

- The unit test calls `parseEnv(source)` with a plain object as `source`.

## Requirements

### Requirement: Env check at startup

The back app SHALL check `PORT` and `CORS_ORIGIN` before it starts. A missing variable SHALL get its default value: `PORT` 3000, `CORS_ORIGIN` `http://localhost:3001`. A wrong value SHALL stop the start with an `EnvError`. The message of the `EnvError` SHALL name each wrong variable and SHALL NOT have its value.

#### Scenario: Missing values get defaults (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result is `{ PORT: 3000, CORS_ORIGIN: 'http://localhost:3001' }`

#### Scenario: Wrong port stops the start (SEC-07.3)

- **WHEN** `parseEnv({ PORT: 'abc' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `PORT`

#### Scenario: Wrong origin stops the start (SEC-07.3)

- **WHEN** `parseEnv({ CORS_ORIGIN: 'https://app.example/path' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `CORS_ORIGIN`

#### Scenario: Error message has no values (SEC-07.3)

- **WHEN** `parseEnv({ CORS_ORIGIN: 'secret-value-123' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message does not have `secret-value-123`
