# cors

## Purpose

The browser can call the back app from the origin of the front app.

Shared data of the examples:

- The e2e test starts `AppModule`, calls `configureApp(app)` and sends the requests with supertest.
- `CORS_ORIGIN` is not set, except where a scenario gives a value.

## Requirements

### Requirement: Requests from the front app

The back app SHALL allow cross-origin requests from the origin in `CORS_ORIGIN`. When `CORS_ORIGIN` is not set, the allowed origin SHALL be `http://localhost:3001`. The back app SHALL NOT send `Access-Control-Allow-Origin` to another origin.
The back app SHALL expose the header `Retry-After` to the browser (`Access-Control-Expose-Headers`).

#### Scenario: Preflight from the front app

- **WHEN** the browser sends `OPTIONS /` with `Origin: http://localhost:3001` and `Access-Control-Request-Method: POST`
- **THEN** the back app returns `204`
- **AND** the header `Access-Control-Allow-Origin` is `http://localhost:3001`
- **AND** the header `Access-Control-Allow-Methods` has `POST`

#### Scenario: Request from the front app

- **WHEN** the browser sends `GET /` with `Origin: http://localhost:3001`
- **THEN** the back app returns `200`
- **AND** the header `Access-Control-Allow-Origin` is `http://localhost:3001`
- **AND** the header `Access-Control-Expose-Headers` is `Retry-After`

#### Scenario: Request from another origin

- **WHEN** the browser sends `GET /` with `Origin: https://other.example`
- **THEN** the response has no header `Access-Control-Allow-Origin`

#### Scenario: Origin from the environment

- **GIVEN** `CORS_ORIGIN` is `https://app.example`
- **WHEN** the browser sends `GET /` with `Origin: https://app.example`
- **THEN** the header `Access-Control-Allow-Origin` is `https://app.example`
