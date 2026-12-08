# Delta for back-config

## ADDED Requirements

### Requirement: Trusted proxy variable

`parseEnv()` SHALL accept `TRUST_PROXY` as an integer from 0 to 5. The default SHALL be 0.

#### Scenario: Missing proxy count is 0 (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** the result has `TRUST_PROXY: 0`

#### Scenario: Wrong proxy count stops the start (SEC-07.3)

- **WHEN** `parseEnv({ TRUST_PROXY: 'true' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `TRUST_PROXY`
