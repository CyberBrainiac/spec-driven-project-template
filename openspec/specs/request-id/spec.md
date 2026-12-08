# request-id

## Purpose

Each response of the back app has a request ID. The error log and the error body have the same ID, so a report of a user leads to the log line.

Shared data of the examples:

For the requirements "Request ID of each response" and "Request ID from the client":

- The `http` test builds the app with `createTestApp({ controllers: [ProbeController] })` and sends the requests with supertest.
- A UUID is a text that matches `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`.

## Requirements

### Requirement: Request ID of each response

The back app SHALL give each request an ID and SHALL send it in the response header `X-Request-Id`. When the request has no valid `X-Request-Id`, the ID SHALL be a new UUID. Each error response SHALL have the same ID, also a response of the body limit or the rate limit.

#### Scenario: New request ID

- **WHEN** the client sends `GET /` with no `X-Request-Id`
- **THEN** the response has the header `X-Request-Id` with a UUID

#### Scenario: Two requests get two IDs

- **WHEN** the client sends `GET /` two times with no `X-Request-Id`
- **THEN** the two responses have two different `X-Request-Id` values

#### Scenario: Error response has the request ID

- **WHEN** the client sends `GET /probe/private` with no session and with `X-Request-Id: edge-7f3a9c21`
- **THEN** the back app returns `401`
- **AND** the header `X-Request-Id` is `edge-7f3a9c21`
- **AND** the body has `metadata.requestId: 'edge-7f3a9c21'`

#### Scenario: Body limit response has the request ID (SEC-09.3)

- **WHEN** the client sends `POST /probe` with a JSON body of 200 kB
- **THEN** the back app returns `413`
- **AND** the header `X-Request-Id` is a UUID
- **AND** the body has `metadata.requestId` with the same UUID

### Requirement: Request ID from the client

The back app SHALL keep the request header `X-Request-Id` when it has 8 to 64 characters of `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`. Else it SHALL make a new UUID.

#### Scenario: Valid request ID is kept

- **WHEN** the client sends `GET /` with `X-Request-Id: edge-7f3a9c21`
- **THEN** the header `X-Request-Id` of the response is `edge-7f3a9c21`

#### Scenario: Unsafe request ID is replaced (SEC-03.10)

- **WHEN** the client sends `GET /` with `X-Request-Id: fake id "level":"error"`
- **THEN** the header `X-Request-Id` of the response is a UUID
