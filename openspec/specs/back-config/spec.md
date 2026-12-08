# back-config

## Purpose

The back app checks its env variables when it starts.

Shared data of the examples:

- The unit test calls `parseEnv(source)` with a plain object as `source`.

## Requirements

### Requirement: Env check at startup

The back app SHALL check each variable of the schema of `parseEnv()` before it starts. A missing variable SHALL get its default value. A wrong value SHALL stop the start with an `EnvError`. The message of the `EnvError` SHALL name each wrong variable and SHALL NOT have its value.
The defaults of `PORT` and `CORS_ORIGIN` SHALL be 3000 and `http://localhost:3001`.

#### Scenario: Missing values get defaults (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `PORT: 3000` and `CORS_ORIGIN: 'http://localhost:3001'`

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

### Requirement: App version variable

`parseEnv()` SHALL accept `APP_VERSION` with 1 to 64 characters of `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`. The default SHALL be `unknown`.

#### Scenario: Missing version is unknown (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `APP_VERSION: 'unknown'`

#### Scenario: Wrong version stops the start (SEC-07.3)

- **WHEN** `parseEnv({ APP_VERSION: 'v1 <script>' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `APP_VERSION`

### Requirement: Trusted proxy variable

`parseEnv()` SHALL accept `TRUST_PROXY` as an integer from 0 to 5. The default SHALL be 0.

#### Scenario: Missing proxy count is 0 (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `TRUST_PROXY: 0`

#### Scenario: Wrong proxy count stops the start (SEC-07.3)

- **WHEN** `parseEnv({ TRUST_PROXY: 'true' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `TRUST_PROXY`

### Requirement: Log format variable

`parseEnv()` SHALL accept `LOG_FORMAT` `text` or `json`. The default SHALL be `text`.

#### Scenario: Missing log format is text (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `LOG_FORMAT: 'text'`

#### Scenario: Wrong log format stops the start (SEC-07.3)

- **WHEN** `parseEnv({ LOG_FORMAT: 'xml' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `LOG_FORMAT`
