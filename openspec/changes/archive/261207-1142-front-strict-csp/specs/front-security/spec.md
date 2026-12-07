# Delta for front-security

Shared data of the examples:

- The unit tests call `buildCsp('abc123', { dev: false, apiOrigin: 'http://localhost:3000' })`, except where a scenario gives other values.
- The unit tests of the proxy call `proxy(new NextRequest('http://localhost:3001/'))`.
- `CSP_MODE` is not set, except where a scenario gives a value.
- The journey tests run the production build with `CSP_MODE=enforce`.

## ADDED Requirements

### Requirement: Strict content security policy

The policy of the front app SHALL allow a script only with the nonce of the response or from a script that has it (`'strict-dynamic'`). Outside development, `script-src` SHALL NOT have `'unsafe-inline'` or `'unsafe-eval'`. A `<style>` element SHALL need the nonce. Only a `style` attribute SHALL be allowed with no nonce (`style-src-attr 'unsafe-inline'`). The policy SHALL have `object-src 'none'`, `base-uri 'none'` and `frame-ancestors 'none'`. `connect-src` SHALL allow the origin of the back app.

#### Scenario: Production policy is strict (SEC-05.8)

- **WHEN** the test calls `buildCsp()`
- **THEN** `script-src` is `'self' 'nonce-abc123' 'strict-dynamic'`
- **AND** the policy has `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'` and `upgrade-insecure-requests`
- **AND** `script-src` and `style-src` do not have `unsafe-inline` or `unsafe-eval`
- **AND** `style-src-attr` is `'unsafe-inline'`

#### Scenario: Policy allows the back app (SEC-05.8)

- **WHEN** the test calls `buildCsp()`
- **THEN** `connect-src` is `'self' http://localhost:3000`

#### Scenario: Development policy allows eval (SEC-05.8)

- **WHEN** the test calls `buildCsp('abc123', { dev: true, apiOrigin: 'http://localhost:3000' })`
- **THEN** `script-src` has `'unsafe-eval'`
- **AND** the policy does not have `upgrade-insecure-requests`

### Requirement: Nonce of each response

The front app SHALL make a new random nonce for each page response. It SHALL send the policy as `Content-Security-Policy-Report-Only`, or as `Content-Security-Policy` when `CSP_MODE` is `enforce`.

#### Scenario: Each response gets a new nonce (SEC-05.8)

- **WHEN** the test calls `proxy()` two times
- **THEN** each response has a policy with a `'nonce-…'` value of 24 base64 characters
- **AND** the two values are different

#### Scenario: Report-only mode by default (SEC-05.8)

- **WHEN** the test calls `proxy()`
- **THEN** the response has the header `Content-Security-Policy-Report-Only`
- **AND** the response has no header `Content-Security-Policy`
- **AND** the response has `Reporting-Endpoints: csp="/api/csp-report"`

#### Scenario: Enforce mode (SEC-05.8)

- **GIVEN** `CSP_MODE` is `enforce`
- **WHEN** the test calls `proxy()`
- **THEN** the response has the header `Content-Security-Policy`

### Requirement: CSP violation log

`POST /api/csp-report` SHALL log each violation report with `logger.warn`, with the directive, the origin of the blocked URL and the path of the page. The log SHALL NOT have a query string. The route SHALL return `204`. A body over 10 kB SHALL get `413` and no log.

#### Scenario: CSP report is logged (SEC-10.8)

- **WHEN** the browser sends `POST /api/csp-report` with `Content-Type: application/csp-report` and the body `{"csp-report":{"document-uri":"http://localhost:3001/vacancies?token=x","violated-directive":"script-src-elem","blocked-uri":"https://evil.example/a.js?k=1"}}`
- **THEN** the route returns `204`
- **AND** `logger.warn` is called one time with `script-src-elem`, `https://evil.example` and `/vacancies`
- **AND** the call does not have `token=x` or `k=1`

#### Scenario: Large report is refused (SEC-10.8)

- **WHEN** the browser sends `POST /api/csp-report` with a body of 20 kB
- **THEN** the route returns `413`
- **AND** `logger.warn` is not called

### Requirement: Browser blocks a script without the nonce

The browser SHALL NOT run an inline script without the nonce on a page of the front app. The scripts of the front app SHALL run.

#### Scenario: Injected inline script does not run (SEC-05.8) (journey)

- **GIVEN** the HTML of `/` has an injected inline script without the nonce that sets `window.injected = true`
- **WHEN** the test opens `/`
- **THEN** `window.injected` is `undefined`
- **AND** the page gets a `securitypolicyviolation` event

#### Scenario: Front app scripts run with the nonce (SEC-05.8) (journey)

- **WHEN** the test opens `/`
- **THEN** the page gets no `securitypolicyviolation` event
- **AND** the browser console has no CSP error
