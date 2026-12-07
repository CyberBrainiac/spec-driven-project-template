# Delta for access-control

Shared data of the examples:

- The `http` test builds the app with `createTestApp({ controllers: [ProbeController] })`.
- `POST /probe` and `GET /probe` are public routes (change `261207-1136`). `POST /probe` takes the JSON body `{ "name": "Ada" }`.
- `crossSite()` adds `Sec-Fetch-Site: cross-site`, `Sec-Fetch-Mode: cors` and `Origin: https://evil.example`.

## ADDED Requirements

### Requirement: JSON body only

The back app SHALL refuse a request with a body when the media type of `Content-Type` is not `application/json`. The response SHALL be `415 Unsupported Media Type` with the error code `UNSUPPORTED_MEDIA_TYPE`. A request with no body SHALL need no `Content-Type`.

#### Scenario: Form body is rejected (SEC-01.11)

- **WHEN** the client sends `POST /probe` with `Content-Type: application/x-www-form-urlencoded` and the body `name=Ada`
- **THEN** the back app returns `415`
- **AND** the body has `metadata.errorCode: 'UNSUPPORTED_MEDIA_TYPE'`

#### Scenario: Text body is rejected (SEC-01.11)

- **WHEN** the client sends `POST /probe` with `Content-Type: text/plain` and the body `{"name":"Ada"}`
- **THEN** the back app returns `415`

#### Scenario: JSON body with a charset is accepted (SEC-01.11)

- **WHEN** the client sends `POST /probe` with `Content-Type: application/json; charset=utf-8` and the body `{"name":"Ada"}`
- **THEN** the back app returns `201`

### Requirement: Cross-site guard

The back app SHALL refuse a request with `Sec-Fetch-Site: cross-site` with `403 Forbidden` and the error code `FORBIDDEN`. It SHALL accept such a request when the method is `GET` or `HEAD` and `Sec-Fetch-Mode` is `navigate`. It SHALL accept a request with another `Sec-Fetch-Site` value or with no such header.

#### Scenario: Cross-site request cannot change data (SEC-01.12)

- **WHEN** the client sends `POST /probe` with `crossSite()` and a JSON body
- **THEN** the back app returns `403`
- **AND** the body has `metadata.errorCode: 'FORBIDDEN'`

#### Scenario: Cross-site fetch cannot read data (SEC-01.12)

- **WHEN** the client sends `GET /probe` with `crossSite()`
- **THEN** the back app returns `403`

#### Scenario: Cross-site link opens a page (SEC-01.12)

- **WHEN** the client sends `GET /probe` with `Sec-Fetch-Site: cross-site` and `Sec-Fetch-Mode: navigate`
- **THEN** the back app returns `200`

#### Scenario: Same-site request passes (SEC-01.12)

- **WHEN** the client sends `POST /probe` with `Sec-Fetch-Site: same-site` and a JSON body
- **THEN** the back app returns `201`

#### Scenario: Request without fetch metadata passes (SEC-01.12)

- **WHEN** the client sends `POST /probe` with a JSON body and no `Sec-Fetch-Site`
- **THEN** the back app returns `201`
