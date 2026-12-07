# Delta for error-handling

## ADDED Requirements

### Requirement: User ID in the error log

`AllExceptionsFilter` SHALL set `userId` of the `AppError` to the ID of the session user of the request, when there is one. The first line of `logError()` SHALL have `user=<id>`, or `user=-` when the `AppError` has no `userId`.

#### Scenario: Filter gives the user ID (SEC-10.5)

- **GIVEN** the mock request has `user: { id: 'user-a', roles: [] }`
- **AND** the handler throws `new ForbiddenException()`
- **WHEN** the filter catches the exception
- **THEN** the logger gets an `AppError` with `status: 403` and `userId: 'user-a'`

#### Scenario: Log line has the user ID (SEC-10.5)

- **GIVEN** an `AppError` with `code: 'FORBIDDEN'`, `status: 403`, `source: 'http'`, `location: '/example'` and `userId: 'user-a'`
- **WHEN** `logError()` logs it
- **THEN** `Logger.warn` is called one time with a text that has `403`, `FORBIDDEN`, `/example` and `user=user-a`

#### Scenario: Log line without a user (SEC-10.5)

- **GIVEN** an `AppError` with `code: 'UNAUTHORIZED'`, `status: 401`, `source: 'http'` and no `userId`
- **WHEN** `logError()` logs it
- **THEN** the text of the `Logger.warn` call has `user=-`
