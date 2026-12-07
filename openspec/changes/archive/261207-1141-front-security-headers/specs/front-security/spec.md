# Delta for front-security

Shared data of the examples:

- The unit test imports `SECURITY_HEADERS` and the default export of `next.config.ts`.

## ADDED Requirements

### Requirement: Security headers of the front app

Each response of the front app SHALL have these headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin` and `Strict-Transport-Security: max-age=31536000; includeSubDomains`.

#### Scenario: Headers stop type guessing and URL leaks (SEC-05.3)

- **WHEN** the test reads `SECURITY_HEADERS`
- **THEN** it has `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`

#### Scenario: Front app cannot be framed (SEC-05.9)

- **WHEN** the test reads `SECURITY_HEADERS`
- **THEN** it has `X-Frame-Options: DENY` and `Cross-Origin-Opener-Policy: same-origin`

#### Scenario: Headers apply to each path (SEC-05.3)

- **WHEN** the test calls `headers()` of the Next.js config
- **THEN** the result has one entry with the source `/:path*` and all headers of `SECURITY_HEADERS`
- **AND** one header is `Strict-Transport-Security: max-age=31536000; includeSubDomains`

### Requirement: No framework header

The front app SHALL NOT send the header `X-Powered-By`.

#### Scenario: Powered-by header is off (SEC-05.3)

- **WHEN** the test reads the Next.js config
- **THEN** `poweredByHeader` is `false`
