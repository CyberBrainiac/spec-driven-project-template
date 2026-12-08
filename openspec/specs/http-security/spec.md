# http-security

## Purpose

Each response of the back app has the security headers. The back app limits the body size and the request rate of each IP address.

Shared data of the examples:

- The `http` test builds the app with `createTestApp()` and sends the requests with supertest.
- `NODE_ENV` is `test`, so the error responses have no debug fields.
- `GET /` is the route of `AppController`. It returns `200`.

## Requirements

### Requirement: Security headers of the back app

Each response of the back app SHALL have these headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security` with `max-age=31536000`, and `Content-Security-Policy` with `default-src 'none'` and `frame-ancestors 'none'`.
The back app SHALL NOT send the header `X-Powered-By`.

#### Scenario: Security headers are set (SEC-05.1)

- **WHEN** the client sends `GET /`
- **THEN** the response has `X-Content-Type-Options: nosniff`
- **AND** the response has no header `X-Powered-By`

#### Scenario: Back app cannot be framed (SEC-05.9)

- **WHEN** the client sends `GET /`
- **THEN** the response has `X-Frame-Options: DENY`
- **AND** the header `Content-Security-Policy` has `frame-ancestors 'none'`

#### Scenario: Browser keeps HTTPS (SEC-07.8)

- **WHEN** the client sends `GET /`
- **THEN** the header `Strict-Transport-Security` has `max-age=31536000`

#### Scenario: Error response has the security headers (SEC-05.1)

- **WHEN** the client sends `GET /unknown-route`
- **THEN** the back app returns `404`
- **AND** the response has `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`

### Requirement: Body size limit

The back app SHALL refuse a JSON body over 100 kB with `413 Payload Too Large`. The error response SHALL have the error code `PAYLOAD_TOO_LARGE`.

#### Scenario: Large body is rejected (SEC-09.3)

- **WHEN** the client sends `POST /` with a JSON body of 200 kB
- **THEN** the back app returns `413`
- **AND** the body is an error response with `metadata.errorCode: 'PAYLOAD_TOO_LARGE'` and no debug fields

### Requirement: Rate limit

The back app SHALL accept 100 requests in 60 seconds from one IP address. It SHALL refuse each next request in the same 60 seconds with `429 Too Many Requests`, the error code `TOO_MANY_REQUESTS` and the header `Retry-After`.

#### Scenario: Too many requests are limited (SEC-09.1)

- **GIVEN** the client sent `GET /` 100 times in the last 60 seconds
- **WHEN** the client sends `GET /` one more time
- **THEN** the back app returns `429`
- **AND** the body has `metadata.errorCode: 'TOO_MANY_REQUESTS'`
- **AND** the header `Retry-After` is a number of seconds from 1 to 60

### Requirement: Client IP address behind a proxy

The rate limit SHALL count the requests of each client IP address. The back app SHALL take the client IP address from `X-Forwarded-For` only through the number of trusted proxies in `TRUST_PROXY`. When `TRUST_PROXY` is 0, the back app SHALL ignore `X-Forwarded-For`.

#### Scenario: Clients behind one proxy have separate limits (SEC-09.8)

- **GIVEN** `TRUST_PROXY` is `1`
- **AND** the client sent `GET /` 100 times in the last 60 seconds with `X-Forwarded-For: 203.0.113.1`
- **WHEN** the client sends `GET /` with `X-Forwarded-For: 203.0.113.2`
- **THEN** the back app returns `200`

#### Scenario: Forwarded address without a proxy is ignored (SEC-09.8)

- **GIVEN** `TRUST_PROXY` is not set
- **AND** the client sent `GET /` 100 times in the last 60 seconds, each time with another `X-Forwarded-For` address
- **WHEN** the client sends `GET /` with `X-Forwarded-For: 203.0.113.250`
- **THEN** the back app returns `429`

#### Scenario: Fake first address behind a proxy is ignored (SEC-09.8)

- **GIVEN** `TRUST_PROXY` is `1`
- **AND** the client sent `GET /` 100 times in the last 60 seconds with `X-Forwarded-For: <another address each time>, 203.0.113.1`
- **WHEN** the client sends `GET /` with `X-Forwarded-For: 198.51.100.9, 203.0.113.1`
- **THEN** the back app returns `429`
