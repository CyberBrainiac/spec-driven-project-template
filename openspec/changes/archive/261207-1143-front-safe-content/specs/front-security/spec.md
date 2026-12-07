# Delta for front-security

Shared data of the examples:

- The unit tests call the functions directly. The test of `SafeHtml` renders it with Testing Library in `jsdom`.

## ADDED Requirements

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
