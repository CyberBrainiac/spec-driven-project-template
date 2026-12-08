# outbound-requests

## Purpose

The back app sends each request to another server through `safeFetch()`: only to allowed hosts over HTTPS, never to a private address, with time, size and rate limits. `fetchJson()` also checks the shape of the response.

Shared data of the examples:

- The unit test calls `createSafeFetch({ hosts, lookup, transport })` with fakes.
- `hosts` has one allowed host: `{ host: 'jobs.example', maxConcurrent: 1, minIntervalMs: 1000 }`.
- The fake `lookup` returns `93.184.216.34` for each host, except where a scenario gives another address.
- The fake `transport` returns `200` with the body `{"title":"Developer"}`, except where a scenario gives another response.
- "The call fails with `X`" means: the call rejects with an `OutboundRequestError` with `reason: 'X'`.

## Requirements

### Requirement: Allowed hosts only

The back app SHALL send an outbound request only over HTTPS and only to a host in `ALLOWED_HOSTS`. It SHALL check the URL before it sends.

#### Scenario: Host outside the allowlist is refused (SEC-08.1)

- **WHEN** the code calls `safeFetch('https://other.example/jobs')`
- **THEN** the call fails with `HOST_NOT_ALLOWED`
- **AND** the transport is not called

#### Scenario: Plain HTTP is refused (SEC-08.2)

- **WHEN** the code calls `safeFetch('http://jobs.example/jobs')`
- **THEN** the call fails with `PROTOCOL_NOT_ALLOWED`
- **AND** the transport is not called

### Requirement: No private address

The back app SHALL NOT connect to a private address. A private address is an address in the ranges of `design.md` §2.1, also as an IPv4-mapped IPv6 address.

#### Scenario: Fetch to a private address is refused (SEC-08.2)

- **GIVEN** the fake `lookup` returns one of these addresses for `jobs.example`: `127.0.0.1`, `10.0.0.1`, `172.16.0.1`, `192.168.1.1`, `169.254.169.254`, `0.0.0.0`, `::1`, `fc00::1`, `fe80::1`, `::ffff:10.0.0.1`
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `PRIVATE_ADDRESS` for each address
- **AND** no socket connects

#### Scenario: Public address is accepted (SEC-08.2)

- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the result has `status: 200`

### Requirement: Checked redirects

The back app SHALL check the URL of each redirect as a new outbound request. It SHALL follow 3 redirects at most in one call.

#### Scenario: Redirect to another host is refused (SEC-08.3)

- **GIVEN** the transport returns `302` with `Location: https://internal.example/admin`
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `HOST_NOT_ALLOWED`

#### Scenario: Redirect to a private address is refused (SEC-08.3)

- **GIVEN** the transport returns `302` with `Location: https://jobs.example/next`
- **AND** the fake `lookup` returns `10.0.0.1` for the second request
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `PRIVATE_ADDRESS`

#### Scenario: Fourth redirect is refused (SEC-08.3)

- **GIVEN** the transport returns `302` with `Location: https://jobs.example/next` for 4 requests
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `TOO_MANY_REDIRECTS`
- **AND** the transport is called 4 times

### Requirement: Time and size limits

An outbound call SHALL stop after 10 seconds, with all redirects. A response body SHALL be 5 MB or less. The caller SHALL NOT make a limit higher.

#### Scenario: Slow response stops at the timeout (SEC-08.4)

- **GIVEN** the transport sends no response
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`, and 10 seconds go by
- **THEN** the call fails with `TIMEOUT`

#### Scenario: Large response is refused (SEC-08.4)

- **GIVEN** the transport returns a body of 6 MB
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `RESPONSE_TOO_LARGE`

### Requirement: Checked response shape

`fetchJson()` SHALL check the JSON body with the schema of the caller. It SHALL return only the fields of the schema. A body that does not agree with the schema SHALL give no data.

#### Scenario: Response with a wrong shape is refused (SEC-08.5)

- **GIVEN** the transport returns the body `{"title":5}`
- **WHEN** the code calls `fetchJson('https://jobs.example/jobs', z.object({ title: z.string() }))`
- **THEN** the call fails with `INVALID_RESPONSE`

#### Scenario: Only the schema fields are returned (SEC-08.5)

- **GIVEN** the transport returns the body `{"title":"Developer","isAdmin":true}`
- **WHEN** the code calls `fetchJson('https://jobs.example/jobs', z.object({ title: z.string() }))`
- **THEN** the result is `{ title: 'Developer' }`

### Requirement: Log and rate limit of outbound requests

The back app SHALL write one log line for each outbound request with the method, the host, the path, the status and the time. The line SHALL NOT have the query string or the headers. The back app SHALL start at most `maxConcurrent` requests to one host at one time, and SHALL wait `minIntervalMs` between two starts.

#### Scenario: Each request is logged without the query (SEC-08.8)

- **WHEN** the code calls `safeFetch('https://jobs.example/jobs?token=abc')`
- **THEN** `Logger.log` is called one time with a text that has `GET`, `jobs.example`, `/jobs` and `200`
- **AND** the text does not have `token=abc`

#### Scenario: Requests to one host wait for the limit (SEC-09.5)

- **WHEN** the code calls `safeFetch('https://jobs.example/a')` and `safeFetch('https://jobs.example/b')` at the same time
- **THEN** the transport starts the second request after the first request ends
- **AND** 1000 ms or more after the first request starts
