# Delta for http-security

## ADDED Requirements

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
