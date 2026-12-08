# Delta for back-config

## ADDED Requirements

### Requirement: Log format variable

`parseEnv()` SHALL accept `LOG_FORMAT` `text` or `json`. The default SHALL be `text`.

#### Scenario: Missing log format is text (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `LOG_FORMAT: 'text'`

#### Scenario: Wrong log format stops the start (SEC-07.3)

- **WHEN** `parseEnv({ LOG_FORMAT: 'xml' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `LOG_FORMAT`
