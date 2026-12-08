# Delta for access-control

Shared data of the examples:

- The `http` test builds the app with `createTestApp({ controllers: [ProbeController], verifier })`.
- `verifier` is a mock `SessionVerifier`. "No session" means that `verify()` returns `null`. "User A" means that `verify()` returns `{ id: 'user-a', roles: [] }`. "Admin" means `{ id: 'admin-1', roles: ['admin'] }`.
- `GET /probe/private` has no decorator. `GET /probe/me` returns the ID of the session user. `GET /probe/admin` has `@Roles('admin')`.

## ADDED Requirements

### Requirement: Deny by default

The back app SHALL refuse each request to a route without `@Public()` with `401 Unauthorized` and the error code `UNAUTHORIZED` when the request has no session. A route with `@Public()` SHALL need no session.

#### Scenario: Anonymous user cannot call a protected route (SEC-01.3)

- **GIVEN** no session
- **WHEN** the client sends `GET /probe/private`
- **THEN** the back app returns `401`
- **AND** the body has `metadata.errorCode: 'UNAUTHORIZED'`

#### Scenario: Public route needs no session (SEC-01.3)

- **GIVEN** no session
- **WHEN** the client sends `GET /`
- **THEN** the back app returns `200`

#### Scenario: Route list check (SEC-01.3)

- **GIVEN** no session
- **WHEN** the test sends a request to each route of the app that has no `@Public()`
- **THEN** each response has the status `401`

### Requirement: Session user

The handler SHALL get the user only from the verified session, through `@CurrentUser()`.

#### Scenario: Session user reaches the handler (SEC-01.5)

- **GIVEN** user A
- **WHEN** the client sends `GET /probe/me`
- **THEN** the back app returns `200`
- **AND** `data` is `{ "id": "user-a" }`

#### Scenario: User ID in the body is rejected (SEC-01.5)

- **GIVEN** user A
- **WHEN** the client sends `POST /probe` with the body `{ "name": "Ada", "userId": "user-b" }`
- **THEN** the back app returns `400`

### Requirement: Role check

The back app SHALL refuse a request to a route with `@Roles()` with `403 Forbidden` and the error code `FORBIDDEN` when the session user has none of the roles.

#### Scenario: Regular user cannot call an admin route (SEC-01.4)

- **GIVEN** user A
- **WHEN** the client sends `GET /probe/admin`
- **THEN** the back app returns `403`
- **AND** the body has `metadata.errorCode: 'FORBIDDEN'`

#### Scenario: Admin calls an admin route (SEC-01.4)

- **GIVEN** admin
- **WHEN** the client sends `GET /probe/admin`
- **THEN** the back app returns `200`

### Requirement: Fail closed

When the session check throws, the back app SHALL refuse the request with `401` and SHALL log the error with the level `error`. The response SHALL NOT have the text of the error.

#### Scenario: Broken session check denies access (SEC-10.2)

- **GIVEN** `verify()` throws `new Error('session store down')`
- **WHEN** the client sends `GET /probe/private`
- **THEN** the back app returns `401`
- **AND** the body does not have the text `session store down`
- **AND** the error logger gets an `AppError` with `status: 500`
