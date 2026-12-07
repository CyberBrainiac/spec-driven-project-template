# front-security

## Purpose

The front app sends the security headers and a strict Content Security Policy with a new nonce for each page, and logs the CSP violations. It shows outside HTML, links and redirect targets only through safe helpers.

Shared data of the examples:

For the requirements "Security headers of the front app" to "No framework header":

- The unit test imports `SECURITY_HEADERS` and the default export of `next.config.ts`.

For the requirements "Strict content security policy" to "Browser blocks a script without the nonce":

- The unit tests call `buildCsp('abc123', { dev: false, apiOrigin: 'http://localhost:3000' })`, except where a scenario gives other values.
- The unit tests of the proxy call `proxy(new NextRequest('http://localhost:3001/'))`.
- `CSP_MODE` is not set, except where a scenario gives a value.
- The journey tests run the production build with `CSP_MODE=enforce`.

For the requirements "Sanitized outside HTML" to "Safe redirect target":

- The unit tests call the functions directly. The test of `SafeHtml` renders it with Testing Library in `jsdom`.

## Requirements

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

### Requirement: Sanitized outside HTML

`sanitizeHtml()` SHALL keep only the tags `p`, `br`, `ul`, `ol`, `li`, `strong`, `em`, `b`, `i`, `h3`, `h4` and `a`, and only the attribute `href`. It SHALL remove an `href` that is not an `https:` or `http:` URL. Each `a` SHALL have `rel="noopener noreferrer nofollow"` and `target="_blank"`.

#### Scenario: Unsafe HTML in a vacancy description is removed (SEC-03.5)

- **WHEN** the code calls `sanitizeHtml('<img src=x onerror=alert(1)><p>Hello</p><script>alert(2)</script>')`
- **THEN** the result is `<p>Hello</p>`

#### Scenario: Unsafe link in a description loses its target (SEC-03.6)

- **WHEN** the code calls `sanitizeHtml('<a href="javascript:alert(1)">Apply</a>')`
- **THEN** the result has an `a` with the text `Apply` and no `href`

#### Scenario: Web link in a description is kept (SEC-08.6)

- **WHEN** the code calls `sanitizeHtml('<a href="https://jobs.example/1">Apply</a>')`
- **THEN** the `a` has `href="https://jobs.example/1"`, `rel="noopener noreferrer nofollow"` and `target="_blank"`

### Requirement: Safe HTML component

`SafeHtml` SHALL render the result of `sanitizeHtml()` of its `html` prop.

#### Scenario: SafeHtml renders sanitized HTML (SEC-03.5)

- **WHEN** the test renders `<SafeHtml html='<p onclick="alert(1)">Hello</p>' />`
- **THEN** the document has a `p` with the text `Hello`
- **AND** the `p` has no `onclick` attribute

### Requirement: Safe outside link

`safeHttpUrl()` SHALL return the URL when its protocol is `https:` or `http:`. It SHALL return `null` for each other protocol, for a relative URL and for a text that is not a URL.

#### Scenario: javascript URL is not rendered as a link (SEC-03.6)

- **WHEN** the code calls `safeHttpUrl()` with `javascript:alert(1)`, with `data:text/html,<script>alert(1)</script>` and with `/jobs/1`
- **THEN** each result is `null`

#### Scenario: Web URL is kept (SEC-03.6)

- **WHEN** the code calls `safeHttpUrl('https://jobs.example/1?ref=a')`
- **THEN** the result is `https://jobs.example/1?ref=a`

### Requirement: Safe redirect target

`safeRedirectPath()` SHALL return the value when it is a path of the front app. Else it SHALL return `/`. A path of the front app starts with `/`, has no `/` or `\` as the second character, and has no control character.

#### Scenario: External redirect is refused (SEC-03.7)

- **WHEN** the code calls `safeRedirectPath()` with `//evil.example`, with `/\evil.example`, with `https://evil.example` and with `/\t/evil.example` (a tab after the first slash)
- **THEN** each result is `/`

#### Scenario: Missing redirect goes home (SEC-03.7)

- **WHEN** the code calls `safeRedirectPath(null)`
- **THEN** the result is `/`

#### Scenario: Local path is kept (SEC-03.7)

- **WHEN** the code calls `safeRedirectPath('/vacancies?page=2')`
- **THEN** the result is `/vacancies?page=2`

#### Scenario: Path with a control character is refused (SEC-03.7)

- **WHEN** the code calls `safeRedirectPath('/vacancies\n')`
- **THEN** the result is `/`
