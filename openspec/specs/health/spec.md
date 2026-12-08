# health

## Purpose

`GET /health` tells a host or a container check that the back app runs, and which version runs.

Shared data of the examples:

For the requirement "Health route":

- The `http` test builds the app with `createTestApp()` and sends the requests with supertest.
- The requests have no session.

## Requirements

### Requirement: Health route

`GET /health` SHALL return `200` with the data `{ status: 'ok', version }`. `version` SHALL be the value of `APP_VERSION`. The route SHALL need no session and SHALL have no rate limit.

#### Scenario: Health route answers (SEC-01.3)

- **GIVEN** `APP_VERSION` is `4f2c9e1`
- **WHEN** the client sends `GET /health`
- **THEN** the back app returns `200`
- **AND** the body is `{ success: true, data: { status: 'ok', version: '4f2c9e1' }, statusCode: 200 }`

#### Scenario: Health route without a version

- **GIVEN** `APP_VERSION` is not set
- **WHEN** the client sends `GET /health`
- **THEN** the body has `data: { status: 'ok', version: 'unknown' }`

#### Scenario: Health route has no rate limit (SEC-09.1)

- **GIVEN** the client sent `GET /health` 150 times in the last 60 seconds
- **WHEN** the client sends `GET /health` one more time
- **THEN** the back app returns `200`
