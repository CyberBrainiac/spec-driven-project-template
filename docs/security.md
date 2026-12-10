# Security

This document is the entry point to the security of this repository. It gives the security rules of the back app and the front app, the reason for each rule, and how a test, a tool or a review checks it.

Read it before you write or review code that touches request input, authentication, database access, outbound HTTP requests, dependencies, configuration or logs.

The code that applies the rules is in the OpenSpec changes of §0.7. The test scenarios and the code shapes are in those changes, not here.

## 0. Overview

### 0.1 Scope

| Item          | Value                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Apps          | Back app: NestJS 12 on Express (REST now, GraphQL later). Front app: Next.js 16 App Router with React 19.                     |
| Planned parts | PostgreSQL with Prisma, user login, a scraper that reads job platforms, a LinkedIn connection.                                |
| Tooling       | pnpm 10 workspaces, Turborepo 2, GitHub.                                                                                      |
| Exists now    | Global error handling, the response wrapper, CORS, the front API layer. No database, no login, no GraphQL, no feature yet.    |
| Out of scope  | Passkeys and one-time codes, a PWA, local network access, Certificate Transparency. They come with a feature that needs them. |

A rule starts to apply when the first code of its area comes. Example: the SEC-04 rules apply when the first login code comes.

### 0.2 Principles

These six principles are the base of all rules. The OWASP lists, the MDN security pages and the Next.js data security guide agree on them.

1. Check authorization on the server, for each object, in each handler. Deny by default.
2. Accept only the fields that you expect. Return only the fields that the client needs.
3. Send data to SQL, HTML and a shell only through APIs that keep code and data apart.
4. Treat all outside data as untrusted: request input, scraped pages, third-party APIs, dependencies.
5. Make the safe setting the default in shared code (global guards, global validation, security headers). Then a new endpoint is safe with no extra work.
6. Write tests for the "bad user" cases, not only for the "good user" cases.

AI agents write much of the code here. In a 2025 Veracode study, AI-generated code had security flaws in 45% of the tasks. It failed to stop XSS in 86% and log injection in 88% of the cases. So each rule has an ID and a check, and a spec names the rule in its scenarios.

### 0.3 Risk map

The ten most common security errors for this stack. The order comes from the OWASP Top 10:2025 and the OWASP API Security Top 10:2023, then from how often the error occurs in a Next.js + NestJS + Prisma app.

| Section | Risk                                          | OWASP                   | Why it is a risk here                                                                                  |
| ------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| §1      | Broken access control, CSRF                   | A01, API1, API5         | A query by `id` only, auth only in the Next.js proxy, a cookie session that another site can use.      |
| §2      | Mass assignment and data exposure             | API3, A01               | The request body goes to Prisma as it is. A full database row goes to the client.                      |
| §3      | Injection (SQL, XSS, command, log, prototype) | A05                     | Vacancy texts and links come from other websites. JavaScript objects take keys such as `__proto__`.    |
| §4      | Authentication failures                       | A07, API2               | Weak password hashes, long-lived tokens, tokens in `localStorage`, no limit on login tries.            |
| §5      | Security misconfiguration                     | A02, API8, API9         | Open CORS, no security headers, debug tools in production, a page that another site can frame.         |
| §6      | Software supply chain                         | A03, A08                | Hundreds of npm packages. npm worms in 2025. Critical Next.js and React fixes that need a fast update. |
| §7      | Secrets and cryptographic failures            | A04                     | Secrets in code or in `NEXT_PUBLIC_*` variables. HR contacts are personal data.                        |
| §8      | SSRF and unsafe third-party data              | A01 (SSRF), API7, API10 | The product fetches pages of job platforms. A URL from a user or a page can point to an internal host. |
| §9      | Unrestricted resource consumption             | API4, API6              | No rate limit, no page-size limit, unbounded scraping jobs, slow regular expressions.                  |
| §10     | Error handling and logging failures           | A10, A09                | A `catch` that lets a request continue, internals in an error response, secrets in logs.               |

Insecure design (A06) is a process risk. The workflow rules (§0.5) cover it.

### 0.4 How to read a rule

- Each rule has an ID, for example `SEC-01.2`. The ID never changes. Specs, tests and code comments refer to it.
- **MUST** means: no exception without a written reason in `design.md` of the change.
- Each rule has a reason ("Why") and a check type ("Check"):

| Check     | Meaning                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unit`    | A Vitest unit test next to the code.                                                                                                                                          |
| `http`    | A supertest request to the back app built from `AppModule`, in `apps/back/test/*.e2e-spec.ts`. It runs in the test process with no browser and no running server, in seconds. |
| `journey` | A test in a real browser (scenario mark `(journey)`, `openspec/README.md` §7).                                                                                                |
| `static`  | A text search in the code: `pnpm security:check` (§11).                                                                                                                       |
| `config`  | A check of a config file, for example `next.config.ts` or `pnpm-workspace.yaml`. `pnpm security:check` does the checks that a text search can do.                             |
| `review`  | A person or an agent checks it at code review (§13).                                                                                                                          |

Prove a rule with a `unit` or an `http` test first. Use `journey` only when the browser itself does the check (CSP blocks a script) or one flow goes through both apps. Only SEC-05.8 has a `journey` check.

### 0.5 Rules for the OpenSpec workflow

| ID       | Rule                                                                                                                                                                                                                                  | Why                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| SEC-00.1 | A change that adds an endpoint, a Server Action or a page with data MUST have security scenarios in its spec delta: "no session", "other user's object", "invalid input" and, when it changes data, "cross-site request" (SEC-01.12). | Most access control bugs are a missing "bad user" case. A scenario makes the case visible at review. |
| SEC-00.2 | Write the security scenarios before the code. Their tests MUST fail for the expected reason first.                                                                                                                                    | A test that never failed can pass with no protection.                                                |
| SEC-00.3 | Write the rule ID at the end of the scenario name, for example `Other user cannot read a vacancy (SEC-01.1)`.                                                                                                                         | A search for a rule ID finds its specs and tests.                                                    |
| SEC-00.4 | Run the review checklist (§13) before you set the status `Implemented`.                                                                                                                                                               | Some rules have only a `review` check.                                                               |

### 0.6 Rules for testability

| ID       | Rule                                                                                                                                                                                  | Why                                                                                           | Check    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------- |
| SEC-00.5 | Register global guards, pipes, filters and interceptors as providers in `AppModule` (`APP_GUARD`, `APP_PIPE`, `APP_FILTER`, `APP_INTERCEPTOR`), not with `useGlobal*()` in `main.ts`. | The `http` tests build the app from `AppModule`. Code in `main.ts` does not run in the tests. | `static` |
| SEC-00.6 | Put the app setup that only the app object can do (helmet, CORS, body limits) in `configureApp(app)`. `main.ts` and the `http` tests call it.                                         | A test passes only when production has the same setup.                                        | `review` |

### 0.7 Implementation

These OpenSpec changes apply the rules that need code now. The rules of the areas that do not exist yet (database, login, GraphQL, uploads) apply in the feature changes of those areas.

| Change                                  | Area                                                 | Rules                                                        |
| --------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------ |
| `261124-0853`, `261126-1154` (archived) | Back app: error handling and error responses         | SEC-03.10, SEC-05.5, SEC-10.1                                |
| `261201-1412` (archived)                | Back app: CORS and `configureApp()`                  | SEC-00.6, SEC-05.2                                           |
| `261207-1135` (archived)                | Back app: security headers, body limit, rate limit   | SEC-05.1, SEC-05.9, SEC-07.8, SEC-09.1, SEC-09.3, §12        |
| `261207-1136` (archived)                | Back app: input validation and pagination            | SEC-02.1, SEC-02.2, SEC-03.3, SEC-03.12, SEC-03.15, SEC-09.2 |
| `261207-1137` (archived)                | Back app: deny by default, roles, security event log | SEC-01.3 to SEC-01.5, SEC-10.2, SEC-10.5                     |
| `261207-1138` (archived)                | Back app: CSRF guards                                | SEC-01.11, SEC-01.12                                         |
| `261207-1139` (archived)                | Back app: env variables check at startup             | SEC-07.1, SEC-07.3                                           |
| `261207-1140` (archived)                | Back app: outbound requests                          | SEC-08.1 to SEC-08.5, SEC-08.8, SEC-09.5                     |
| `261207-1141` (archived)                | Front app: security headers                          | SEC-05.3, SEC-05.9, SEC-07.8                                 |
| `261207-1142` (archived)                | Front app: strict CSP                                | SEC-05.8, SEC-10.8                                           |
| `261207-1143` (archived)                | Front app: outside HTML, links and redirects         | SEC-03.4 to SEC-03.7, SEC-08.6                               |
| `261207-1144` (archived)                | Static and config checks                             | §11, SEC-06.3                                                |
| `261207-1145` (archived)                | CI and supply chain                                  | SEC-06.2, SEC-06.4, SEC-06.6, SEC-06.8, SEC-06.9, SEC-07.1   |
| `261208-1414` (archived)                | Node.js runtime                                      | SEC-06.12, SEC-06.13                                         |
| `261208-1519` (archived)                | Back app: health route                               | SEC-01.3, SEC-05.6                                           |
| `261208-1520` (archived)                | Back app: client IP address behind a proxy           | SEC-09.8                                                     |
| `261208-1521` (archived)                | Back app: request ID                                 | SEC-03.10, SEC-10.5                                          |
| `261208-1523` (archived)                | Front app: env variables check                       | SEC-07.3                                                     |
| `261208-1524`                           | Dependency update pull requests                      | SEC-06.14                                                    |
| `261208-1526` (archived)                | Container images                                     | SEC-05.11, SEC-06.13, SEC-06.15, SEC-07.9                    |

---

## 1. SEC-01 Broken access control

**Risk:** a user reads or changes data of another user, or calls an admin function. This is #1 in the OWASP Top 10:2025 and in the API Top 10.

| ID       | Rule                                                                                                                                       | Why                                                                                                                      | Check            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| SEC-01.1 | Each query for user data MUST filter by the owner in the query itself (`where: { id, userId }`). Do not load by `id` only and check later. | A check after the load is easy to forget in one handler. A filter in the query cannot return the object of another user. | `http`           |
| SEC-01.2 | When the object does not exist or the user is not the owner, return `404 Not Found`, not `403`.                                            | `403` tells the attacker that the object exists.                                                                         | `http`           |
| SEC-01.3 | Deny by default: one global auth guard protects all routes. A public route MUST have the `@Public()` decorator.                            | A new route is protected with no extra code. A public route is easy to find in a review.                                 | `http`, `static` |
| SEC-01.4 | An admin function MUST have a role check on the server (`@Roles('admin')`).                                                                | A hidden button in the UI is not a check. Anybody can send the request.                                                  | `http`           |
| SEC-01.5 | Take the user ID from the verified session only. Never from the body, the query or a header that the client sets.                          | The client can set any value.                                                                                            | `http`           |
| SEC-01.6 | Next.js: do not check auth only in `proxy.ts`. Check the session again in each Server Action, Route Handler and data function.             | In 2025, CVE-2025-29927 let one header skip the Next.js middleware. Apps with auth only there were open.                 | `review`         |
| SEC-01.7 | Next.js: each exported Server Action MUST check the session and validate its arguments.                                                    | Each Server Action is a public POST endpoint, also when no page calls it.                                                | `review`         |
| SEC-01.8 | `update` and `delete` filter by the owner (`updateMany` / `deleteMany` with `where: { id, userId }`) and check the count.                  | Same reason as SEC-01.1. The count tells "not found" from "done".                                                        | `unit`           |
| SEC-01.9 | GraphQL: check authorization in each resolver and each field resolver that returns user data.                                              | A nested field can reach data that the top query does not check.                                                         | `http`           |

### CSRF

A page on another site makes the browser send a request to the back app, and the browser adds the user's cookie. The rules apply with the first cookie session (SEC-04.6). A request from a native client (for example a mobile app) has a `Bearer` token and no `Sec-Fetch-*` headers. The browser never adds a `Bearer` token by itself, so such a request has no CSRF risk, and the guards let it through.

| ID        | Rule                                                                                                                                                                                                               | Why                                                                                                                                               | Check              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| SEC-01.10 | A request that changes data MUST use `POST`, `PUT`, `PATCH` or `DELETE`. A `GET` route never changes data.                                                                                                         | `SameSite=Lax` still sends the cookie with a `GET` link from another site.                                                                        | `review`           |
| SEC-01.11 | Back app: a request with a body MUST have `Content-Type: application/json`. Other types get `415`. An upload route (SEC-09.7) is the only exception.                                                               | An HTML form on another site can send only form types and `text/plain`. A cross-site JSON request needs a CORS preflight, which SEC-05.2 refuses. | `http`             |
| SEC-01.12 | Back app: one global guard refuses a request with `Sec-Fetch-Site: cross-site` (`403`). It allows a `GET` link (`Sec-Fetch-Mode: navigate`), `same-origin`, `same-site`, `none` and a request with no such header. | The browser sets this header and a page cannot change it. A link from another site, for example an OAuth callback, must still work.               | `http`             |
| SEC-01.13 | Do not host user content or a third-party app on a subdomain of the product.                                                                                                                                       | `SameSite` and `same-site` trust each subdomain of the site. SEC-01.12 needs both apps on one site; else decide in `design.md`.                   | `review`           |
| SEC-01.14 | Next.js: do not add `serverActions.allowedOrigins` without a reason in `design.md`. A Route Handler that changes data follows SEC-01.10 to SEC-01.12.                                                              | A Server Action compares `Origin` with `Host` by default. A Route Handler has no such check.                                                      | `static`, `review` |

---

## 2. SEC-02 Mass assignment and data exposure

**Risk:** the client sets a field that it must not set (`role`, `userId`), or the server returns a field that the client must not see (a password hash, a token). OWASP API3.

| ID       | Rule                                                                                                                                   | Why                                                                                                | Check            |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------- |
| SEC-02.1 | One global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and `transform`. An unknown field gives `400`.                    | A field that no DTO declares never reaches the code.                                               | `http`           |
| SEC-02.2 | Each body, query and param has a DTO class with `class-validator` decorators. No `any` and no `Record<string, unknown>` as input type. | The global pipe checks only what a DTO declares.                                                   | `static`         |
| SEC-02.3 | Never pass the request body or query to Prisma as it is. Copy the allowed fields one by one.                                           | A new column in the table becomes writable by the client with no code change.                      | `static`         |
| SEC-02.4 | Never return a Prisma model from a controller. Use `select` with the needed fields, or map to a response type of `@repo/shared`.       | A full row has password hashes, tokens and internal flags. A new column leaks with no code change. | `unit`, `review` |
| SEC-02.5 | Next.js: pass to a Client Component only the fields that it shows. Mark server-only modules with `import 'server-only'`.               | Each prop of a Client Component goes to the browser.                                               | `review`         |

---

## 3. SEC-03 Injection

**Risk:** outside data runs as code: SQL, HTML or JavaScript in the browser, a shell command, a log line, an object key. OWASP A05 has the most CVEs of all categories.

### SQL and Prisma

| ID       | Rule                                                                                                                                   | Why                                                                                          | Check    |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------- |
| SEC-03.1 | Use the Prisma query API. Raw SQL uses only the tagged template `$queryRaw` or `Prisma.sql`, with `Prisma.join()` for lists.           | These APIs send each value as a parameter, apart from the SQL text.                          | `static` |
| SEC-03.2 | Do not use `$queryRawUnsafe`, `$executeRawUnsafe` or `Prisma.raw()` with an outside value. A sort column name comes from an allowlist. | These APIs put the value into the SQL text.                                                  | `static` |
| SEC-03.3 | Validate the type of each filter value.                                                                                                | Else an attacker sends an object such as `{ "contains": "" }` and changes the Prisma filter. | `http`   |

### XSS and unsafe URLs (front app)

Vacancy texts, company pages and links come from other websites. Treat them as hostile.

| ID       | Rule                                                                                                                    | Why                                                                                  | Check    |
| -------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------- |
| SEC-03.4 | Show outside text as React text.                                                                                        | React escapes text.                                                                  | `review` |
| SEC-03.5 | Do not use `dangerouslySetInnerHTML` outside the `SafeHtml` component. `SafeHtml` sanitizes the HTML with DOMPurify.    | One place to sanitize is easy to test and to review.                                 | `static` |
| SEC-03.6 | A URL from outside data goes to `href` or `src` only after `safeHttpUrl()`, which allows only `https:` and `http:`.     | React does not block `javascript:` links.                                            | `unit`   |
| SEC-03.7 | A redirect target from a query parameter (`?next=`) goes through `safeRedirectPath()`: a path that starts with one `/`. | `//evil.example` and `/\evil.example` send the user to another site (open redirect). | `unit`   |

### Command, code and log injection (back app)

| ID        | Rule                                                                                               | Why                                                       | Check                             |
| --------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------- |
| SEC-03.8  | Do not use `exec()` or a shell string. Use `execFile()` with an argument array.                    | A shell reads `;`, `                                      | `and`$()` in a value as commands. | `static` |
| SEC-03.9  | Do not use `eval`, `new Function` or `vm` on outside data.                                         | They run the data as code.                                | `static`                          |
| SEC-03.10 | Log structured objects. Remove `\r` and `\n` from an outside value before it goes into a log text. | A line break in a value makes a fake log line.            | `unit`                            |
| SEC-03.11 | A file path from input MUST stay inside its base folder after `path.resolve()`.                    | `../` in a name reads or writes files outside the folder. | `unit`                            |

### Prototype pollution

A key such as `__proto__` in outside data can change `Object.prototype` for the whole process. Then each object can get, for example, `isAdmin: true`.

| ID        | Rule                                                                                                                                   | Why                                                                            | Check              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------ |
| SEC-03.12 | Do not write `obj[key] = value` or a deep merge with an outside key. When you must, refuse `__proto__`, `constructor` and `prototype`. | These are the only keys that reach the prototype.                              | `unit`, `http`     |
| SEC-03.13 | A lookup table with outside keys is a `Map` or an object with no prototype.                                                            | Such a table has no prototype to change.                                       | `review`           |
| SEC-03.14 | Read a flag that can be missing with `Object.hasOwn()`. Loop over own keys (`Object.keys()`), not with `for...in`.                     | A polluted prototype gives inherited values to a plain read and to `for...in`. | `static`, `review` |
| SEC-03.15 | The back app and its tests run with `node --disable-proto=delete`.                                                                     | Node removes `__proto__`, so the most common pollution path does not exist.    | `config`           |

---

## 4. SEC-04 Authentication failures

**Risk:** an attacker guesses or steals a password, a token or a session. OWASP A07 and API2. The rules apply with the first login code. The library choice (SEC-04.1) is a decision of the developer.

| ID        | Rule                                                                                                                                                                                                                                                                                                                                                                                                      | Why                                                                                                                                                                                            | Check            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| SEC-04.1  | Do not write your own auth or crypto. Use a maintained library or an auth service. Ask the developer before you pick one.                                                                                                                                                                                                                                                                                 | Auth code has many small traps. A maintained library has the fixes.                                                                                                                            | `review`         |
| SEC-04.2  | Hash passwords with Argon2id. Never store, log or return a plain password.                                                                                                                                                                                                                                                                                                                                | Argon2id is slow and memory-hard, so a stolen hash list is expensive to crack.                                                                                                                 | `unit`           |
| SEC-04.3  | Login errors are the same for "unknown email" and "wrong password": `401` with one message.                                                                                                                                                                                                                                                                                                               | Two different answers tell which emails have an account.                                                                                                                                       | `http`           |
| SEC-04.4  | Limit login, sign-up and password-reset tries: 5 per minute for each IP and each email.                                                                                                                                                                                                                                                                                                                   | Stops password guessing.                                                                                                                                                                       | `http`           |
| SEC-04.5  | JWT: set the algorithm in `verify`, check `exp`, and give access tokens a life of 15 minutes or less.                                                                                                                                                                                                                                                                                                     | A free algorithm choice accepts `alg: none`. A short life limits a stolen token.                                                                                                               | `unit`           |
| SEC-04.6  | Browser (front app): keep session and refresh tokens in cookies with `HttpOnly`, `Secure` and `SameSite=Strict` (`Lax` when a link from another site must open a logged-in page). Never in `localStorage`. Native client (for example a mobile app): send the access token in `Authorization: Bearer`, and keep the refresh token in the secure storage of the platform (Android Keystore, iOS Keychain). | A script, also an injected one, cannot read an `HttpOnly` cookie. It can read `localStorage`. A native app has no page scripts and no cookies of other sites, so a header token is safe there. | `http`, `static` |
| SEC-04.7  | Logout and password change end the session on the server.                                                                                                                                                                                                                                                                                                                                                 | Deleting the cookie in the browser does not stop a stolen copy.                                                                                                                                | `http`           |
| SEC-04.8  | Passwords: 8 characters minimum, 64 or more allowed, no forced rotation. Check against a breached-password list when possible.                                                                                                                                                                                                                                                                            | Length helps more than character rules. Forced rotation makes weaker passwords.                                                                                                                | `unit`           |
| SEC-04.9  | Each login makes a new random session ID and deletes the old one. The ID holds no user data.                                                                                                                                                                                                                                                                                                              | Stops session fixation: an attacker cannot set the ID before the login.                                                                                                                        | `http`           |
| SEC-04.10 | Password change and password reset end all sessions of the user.                                                                                                                                                                                                                                                                                                                                          | The user changes the password because another person has it.                                                                                                                                   | `http`           |
| SEC-04.11 | The session cookie name has the prefix `__Host-`. Use `__Secure-` with the narrowest `Domain` only when a subdomain must get the cookie.                                                                                                                                                                                                                                                                  | The browser accepts a `__Host-` cookie only with `Secure`, `Path=/` and no `Domain`, so a subdomain cannot set it.                                                                             | `http`           |
| SEC-04.12 | Password reset gives the same answer for a known and an unknown email. The token is random (32 bytes), stored as a hash, used once, and expires in 1 hour or less.                                                                                                                                                                                                                                        | Same as SEC-04.3. A stolen reset link or database row must not give access.                                                                                                                    | `http`, `unit`   |
| SEC-04.13 | The server checks an idle timeout and an absolute timeout of each session.                                                                                                                                                                                                                                                                                                                                | Clearing the client state does not end a stolen session.                                                                                                                                       | `unit`           |
| SEC-04.14 | Login or account link with another site (OAuth / OpenID Connect, for example LinkedIn): the authorization code flow with PKCE and `state`. The back app keeps the provider tokens.                                                                                                                                                                                                                        | The implicit flow puts tokens in the URL. `state` stops a forged callback.                                                                                                                     | `http`, `review` |
| SEC-04.15 | Front app: login and sign-up inputs have `autocomplete="username"`, `"current-password"` or `"new-password"`.                                                                                                                                                                                                                                                                                             | Password managers then work, and users pick strong passwords.                                                                                                                                  | `review`         |

---

## 5. SEC-05 Security misconfiguration

**Risk:** a default or debug setting opens the app. OWASP A02 (up to #2 in 2025), API8 and API9.

| ID        | Rule                                                                                                                                                                                                                                                                    | Why                                                                                                                                           | Check               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| SEC-05.1  | Back app: `helmet()` sets the security headers.                                                                                                                                                                                                                         | One maintained list of headers, for example `nosniff`, and no `X-Powered-By`.                                                                 | `http`              |
| SEC-05.2  | CORS allows only the front app origin from `CORS_ORIGIN`. Never `origin: '*'` or `origin: true`.                                                                                                                                                                        | Another origin must not read responses or send credentialed requests.                                                                         | `http`, `static`    |
| SEC-05.3  | Front app: `next.config.ts` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `poweredByHeader: false`.                                                                                                                    | The browser does not guess file types. Full URLs, with IDs, do not go to other sites.                                                         | `config`, `http`    |
| SEC-05.4  | In production, GraphQL introspection, the GraphQL playground and Swagger UI are off.                                                                                                                                                                                    | They give an attacker the full map of the API.                                                                                                | `http`              |
| SEC-05.5  | Error responses outside development have no stack trace and no internal message (SEC-10.1).                                                                                                                                                                             | Internals help an attacker.                                                                                                                   | `http`              |
| SEC-05.6  | Remove debug, test and old endpoints before merge. Each route is in a spec.                                                                                                                                                                                             | A forgotten endpoint has no protection and no owner.                                                                                          | `review`            |
| SEC-05.7  | Do not turn off TLS checks (`rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED`).                                                                                                                                                                               | Anybody on the network can then read and change the traffic.                                                                                  | `static`            |
| SEC-05.8  | Front app CSP is strict: a nonce for each response and `'strict-dynamic'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`. No `'unsafe-inline'` or `'unsafe-eval'` in `script-src` in production. It starts as `Content-Security-Policy-Report-Only`. | It is the second layer when an XSS gets through: the browser does not run a script without the nonce. A host allowlist is easy to get around. | `config`, `journey` |
| SEC-05.9  | Both apps send `X-Frame-Options: DENY`. The front app also sends `frame-ancestors 'none'` and `Cross-Origin-Opener-Policy: same-origin`.                                                                                                                                | Another site cannot frame the app (clickjacking) or keep a `window` reference to it (cross-site leaks).                                       | `http`, `config`    |
| SEC-05.10 | When a service is deleted, delete the DNS record of its subdomain too.                                                                                                                                                                                                  | Else another person can serve pages on the subdomain (subdomain takeover), and SEC-01.13 trusts it.                                           | `review`            |
| SEC-05.11 | The last stage of each Dockerfile has a `USER` that is not `root` or `0`. The images use the user `node`. (NEW in change `261208-1526`)                                                                                                                                 | A hole in the app then gives an attacker no root rights in the container.                                                                     | `config`            |

---

## 6. SEC-06 Software supply chain

**Risk:** a bad or old package runs code in the app or on the developer PC. OWASP A03 (new in 2025) and A08. In September 2025 the "Shai-Hulud" worm used stolen maintainer tokens to publish infected versions of more than 700 npm packages.

| ID        | Rule                                                                                                                                                                                                                                                                                                                                                                                                 | Why                                                                                                                                                                      | Check    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| SEC-06.1  | Add a dependency only when the task needs it. Before you add it, check on npmjs.com that the name is correct and the package is maintained and widely used.                                                                                                                                                                                                                                          | AI agents sometimes invent package names, and attackers publish packages with such names.                                                                                | `review` |
| SEC-06.2  | Commit `pnpm-lock.yaml`. CI installs with `pnpm install --frozen-lockfile`.                                                                                                                                                                                                                                                                                                                          | Each install gets the reviewed versions.                                                                                                                                 | `config` |
| SEC-06.3  | `pnpm-workspace.yaml` sets `minimumReleaseAge: 1440` (one day).                                                                                                                                                                                                                                                                                                                                      | Infected versions are usually found and removed within hours.                                                                                                            | `config` |
| SEC-06.4  | Install scripts stay blocked (pnpm 10 default). A package gets into `onlyBuiltDependencies` only with a reason in the commit message.                                                                                                                                                                                                                                                                | The 2025 worms ran from install scripts.                                                                                                                                 | `config` |
| SEC-06.5  | No version ranges `*`, `latest` or `x`.                                                                                                                                                                                                                                                                                                                                                              | Such a range installs any new version, also an infected one.                                                                                                             | `static` |
| SEC-06.6  | CI runs `pnpm audit --audit-level high`. A high or critical issue blocks the merge.                                                                                                                                                                                                                                                                                                                  | Known holes do not reach `main`.                                                                                                                                         | `config` |
| SEC-06.7  | Update Next.js and React within days of a critical security release.                                                                                                                                                                                                                                                                                                                                 | In December 2025, CVE-2025-55182 ("React2Shell") gave remote code execution through React Server Functions.                                                              | `review` |
| SEC-06.8  | GitHub Actions: pin each action to a full commit SHA. Workflows have `permissions: contents: read`, and a job gets more only when it needs it.                                                                                                                                                                                                                                                       | A tag can move to new code. The 2025 worm added workflows that used broad tokens.                                                                                        | `static` |
| SEC-06.9  | In each real app made from this template, `main` and `development` accept changes only through a pull request with passing CI (GitHub branch rules). This template repository has no branch rules. GitHub and npm accounts that can merge or publish use a passkey or MFA.                                                                                                                           | A stolen password alone cannot change the code.                                                                                                                          | `review` |
| SEC-06.10 | Bundle third-party scripts from npm. A script from a CDN has `integrity` (SRI) and `crossorigin`.                                                                                                                                                                                                                                                                                                    | A changed file on a CDN runs in our pages.                                                                                                                               | `static` |
| SEC-06.11 | Before you merge a dependency update, read the changelog and check the lockfile diff for new packages.                                                                                                                                                                                                                                                                                               | A new hidden dependency is a common attack path.                                                                                                                         | `review` |
| SEC-06.12 | Each PC, CI and production run a Node.js LTS line that gets security fixes. Production runs the exact version of `.nvmrc`. Update `.nvmrc` within days of a Node.js security release. Move to the next LTS line before the end of life of the current line. (NEW in change `261208-1414`)                                                                                                            | A Node.js security release fixes holes in built-in modules, for example HTTP and TLS. A line after its end of life gets no fixes. CI tests only the version of `.nvmrc`. | `review` |
| SEC-06.13 | `.nvmrc` has one exact version. In each `package.json`, `engines.node` is `>=N <N+1` and `@types/node` has the major version N, where N is the major version of `.nvmrc`. Each `FROM node:` tag of a Dockerfile starts with the version of `.nvmrc`, and each `pnpm@` version of a Dockerfile is the version of `packageManager`. (NEW in change `261208-1414`, Dockerfiles in change `261208-1526`) | The version is in 6 places. The check finds the place that a version update forgets.                                                                                     | `config` |
| SEC-06.14 | `.github/dependabot.yml` opens weekly update pull requests for `npm` and `github-actions`, and for `docker` in the folder of each Dockerfile. Each `npm` entry waits `minimumReleaseAge` or more (`cooldown`). (NEW in change `261208-1524`, `docker` in change `261208-1526`)                                                                                                                       | An old version keeps its known holes. A version younger than `minimumReleaseAge` fails `pnpm install` in the pull request.                                               | `config` |
| SEC-06.15 | Each `FROM` of a Dockerfile that names an image has a digest `@sha256:...`. A `FROM` of an earlier stage needs none. (NEW in change `261208-1526`)                                                                                                                                                                                                                                                   | A tag can move to other content. A digest cannot. Dependabot updates the digest (SEC-06.14).                                                                             | `config` |

---

## 7. SEC-07 Secrets and cryptographic failures

**Risk:** a secret leaks through Git, the browser bundle or logs, or personal data is stored without protection. OWASP A04. The product stores HR contacts, which are personal data.

| ID       | Rule                                                                                                                                                                                                               | Why                                                                                                         | Check            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ---------------- |
| SEC-07.1 | No secret in code, tests, docs or commits. Secrets come from env variables. `.env` files stay out of Git; `.env.example` has names with no values. CI scans each pull request and each push to `main` for secrets. | Git keeps each secret forever, also after a delete.                                                         | `static`         |
| SEC-07.2 | Front app: a secret never gets the `NEXT_PUBLIC_` prefix.                                                                                                                                                          | Next.js puts each `NEXT_PUBLIC_*` value into the browser bundle.                                            | `static`         |
| SEC-07.3 | Validate all env variables at startup. The app does not start when a variable is missing or wrong.                                                                                                                 | A missing secret must stop the app, not turn a check off.                                                   | `unit`           |
| SEC-07.4 | Use `crypto.randomBytes()` or `crypto.randomUUID()` for tokens and codes. Never `Math.random()`.                                                                                                                   | `Math.random()` is predictable.                                                                             | `static`         |
| SEC-07.5 | Compare secrets (tokens, signatures) with `crypto.timingSafeEqual`.                                                                                                                                                | `===` stops at the first wrong character, and the time tells how much is correct.                           | `review`         |
| SEC-07.6 | Never store a user's password of another site. Use OAuth or an official API token. Encrypt stored third-party tokens with AES-256-GCM and a key from env.                                                          | A leak of our database must not open the user's other accounts.                                             | `review`         |
| SEC-07.7 | Store only the personal data that a feature needs. A user can delete their HR contacts.                                                                                                                            | Data that we do not keep cannot leak. Data protection law gives people this right.                          | `http`           |
| SEC-07.8 | Production uses HTTPS. Both apps send `Strict-Transport-Security`.                                                                                                                                                 | The browser then never sends a request over plain HTTP.                                                     | `http`, `config` |
| SEC-07.9 | `.dockerignore` has the lines `**/.env` and `**/.env.*`, so no env file goes into the build context of an image. (NEW in change `261208-1526`)                                                                     | A file in the build context can end up in a layer of the image, and each person with the image can read it. | `config`         |

---

## 8. SEC-08 SSRF and unsafe third-party data

**Risk:** the server fetches a URL that an attacker controls and reaches internal services, or data from a job platform harms the app. OWASP A01 (SSRF), API7 and API10. The product fetches outside pages and APIs, so this risk is high here.

| ID       | Rule                                                                                                                                                                                            | Why                                                                                       | Check    |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------- |
| SEC-08.1 | Outbound requests go only to an allowlist of hosts (the supported job platforms). The list is in one file.                                                                                      | A request to another host is a bug or an attack.                                          | `unit`   |
| SEC-08.2 | A URL from a user or from scraped data: only `https:`, and the resolved IP address is not private, loopback, link-local or unspecified (IPv4 and IPv6).                                         | A public name can resolve to an internal address, for example the cloud metadata service. | `unit`   |
| SEC-08.3 | Follow redirects by hand: check each new URL with SEC-08.1 and SEC-08.2, and follow 3 redirects at most.                                                                                        | An allowed host can redirect to an internal address.                                      | `unit`   |
| SEC-08.4 | Each outbound request has a timeout and a maximum response size.                                                                                                                                | A slow or huge response must not block the app or fill its memory.                        | `unit`   |
| SEC-08.5 | Validate each third-party response with a schema before you save it. Save only the fields that you need.                                                                                        | A platform can change its format, or send hostile data.                                   | `unit`   |
| SEC-08.6 | Third-party HTML and URLs follow SEC-03.5 and SEC-03.6 before they are shown.                                                                                                                   | Scraped text is outside data.                                                             | `unit`   |
| SEC-08.7 | Next.js: `images.remotePatterns` lists exact hosts. No `hostname: '**'`.                                                                                                                        | The image optimizer of Next.js fetches each allowed URL on the server.                    | `config` |
| SEC-08.8 | The scraper process can reach only the hosts that it needs, not the database admin port, other internal services or the cloud metadata address. Log each outbound request (host, status, time). | A second layer when SEC-08.2 has a bug. The log shows an attack.                          | `review` |

---

## 9. SEC-09 Unrestricted resource consumption

**Risk:** one client uses all CPU, memory, database or third-party quota. OWASP API4 and API6.

| ID       | Rule                                                                                                                                                                                                                 | Why                                                                                                                             | Check    |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SEC-09.1 | A global rate limit for each IP address. Auth routes get a lower limit (SEC-04.4).                                                                                                                                   | One client must not take all the capacity.                                                                                      | `http`   |
| SEC-09.2 | Each list endpoint has pagination. The page size has a default and a maximum of 100.                                                                                                                                 | One request must not load the whole table.                                                                                      | `http`   |
| SEC-09.3 | The JSON body limit is 100 kB. Raise it only for one route, with a reason.                                                                                                                                           | A big body uses memory and CPU before any check.                                                                                | `http`   |
| SEC-09.4 | GraphQL: limit the query depth, the query complexity and the number of operations in one batch.                                                                                                                      | One nested query can load millions of rows.                                                                                     | `http`   |
| SEC-09.5 | Scraping and other background jobs have a concurrency limit and a rate limit for each platform.                                                                                                                      | Protects our server, and the platform does not block us.                                                                        | `unit`   |
| SEC-09.6 | Do not build a `RegExp` from user input without escaping it. Avoid nested quantifiers such as `(a+)+`.                                                                                                               | Such a pattern can take minutes on one short text (ReDoS).                                                                      | `static` |
| SEC-09.7 | A file upload has a size limit and a type allowlist.                                                                                                                                                                 | Uploads are the biggest bodies and can carry hostile files.                                                                     | `http`   |
| SEC-09.8 | The back app reads the client IP address from `X-Forwarded-For` only through the number of trusted proxies in `TRUST_PROXY` (default 0: ignore the header). Never `trust proxy: true`. (NEW in change `261208-1520`) | The rate limit and the security event log need the real client address. With a wrong setting, a client chooses its own address. | `http`   |

---

## 10. SEC-10 Error handling and logging failures

**Risk:** an error leaks internals, lets a request continue (fail open), or leaves no trace of an attack. OWASP A10 (new in 2025) and A09.

| ID       | Rule                                                                                                                                                     | Why                                                                                | Check    |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------- |
| SEC-10.1 | One global exception filter. A `500` response has the `ErrorResponse` shape and a generic message. Outside development: no stack, no SQL, no file paths. | Internals help an attacker. `docs/backend-error-handling.md` describes the filter. | `http`   |
| SEC-10.2 | Fail closed: when a guard or an auth check throws, the request is denied. A `catch` in security code never returns "allowed".                            | An error must not open the app.                                                    | `unit`   |
| SEC-10.3 | No empty `catch {}`. Log the error, or throw it again.                                                                                                   | A silent error hides bugs and attacks.                                             | `static` |
| SEC-10.4 | Writes that belong together run in one `prisma.$transaction`.                                                                                            | A failure must not leave half-saved data.                                          | `unit`   |
| SEC-10.5 | Log the security events: failed login, `401`, `403`, owner-check `404`, validation `400`, rate limit `429`. Log the user ID, the route and the time.     | An attack shows as many such events. With no log, nobody sees it.                  | `unit`   |
| SEC-10.6 | Never log passwords, tokens, cookies, full request bodies or HR contact data.                                                                            | Logs go to more people and services than the database.                             | `unit`   |
| SEC-10.7 | The back app uses the Nest `Logger`, not `console.log`.                                                                                                  | One logger has one format and one place to remove secrets.                         | `static` |
| SEC-10.8 | Collect CSP violation reports (SEC-05.8) and log them as security events.                                                                                | A violation report shows an XSS try or a wrong CSP.                                | `unit`   |

---

## 11. Static and config checks

`pnpm security:check` runs these checks on the code (change `261207-1144`). CI runs it on each pull request and each push to `main` (change `261207-1145`). An error stops the check. A review hit is printed for the reviewer.

| Rule      | What the check finds                                                                                                                                           | Folder                                             | Result |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------ |
| SEC-00.5  | `useGlobalGuards`, `useGlobalPipes`, `useGlobalFilters`, `useGlobalInterceptors`                                                                               | `apps/back/src/main.ts`                            | error  |
| SEC-01.3  | Each `@Public()` route                                                                                                                                         | `apps/back/src`                                    | review |
| SEC-01.14 | `allowedOrigins` in the Next.js config                                                                                                                         | `apps/front`                                       | review |
| SEC-02.2  | A `@Body`, `@Query` or `@Param` input with the type `any`                                                                                                      | `apps/back/src`                                    | error  |
| SEC-02.3  | The request body or query passed to Prisma as `data` or `where`                                                                                                | `apps/back/src`                                    | error  |
| SEC-03.2  | `$queryRawUnsafe`, `$executeRawUnsafe`, `Prisma.raw(`                                                                                                          | `apps/back/src`                                    | review |
| SEC-03.5  | `dangerouslySetInnerHTML` outside the `SafeHtml` component                                                                                                     | `apps/front/src`                                   | error  |
| SEC-03.8  | `child_process`, `exec(`, `execSync(`                                                                                                                          | `apps`                                             | review |
| SEC-03.9  | `eval(`, `new Function(`                                                                                                                                       | `apps`                                             | error  |
| SEC-03.12 | `__proto__`, except in `{ __proto__: null }`                                                                                                                   | `apps`                                             | review |
| SEC-03.14 | A `for...in` loop                                                                                                                                              | `apps`                                             | review |
| SEC-03.15 | A back start script or test config without `--disable-proto=delete`                                                                                            | `apps/back`                                        | error  |
| SEC-04.6  | A token, JWT or session in `localStorage`                                                                                                                      | `apps/front/src`                                   | error  |
| SEC-05.2  | `origin: true`, `origin: '*'`                                                                                                                                  | `apps/back/src`                                    | error  |
| SEC-05.7  | `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED`                                                                                                    | whole repository                                   | error  |
| SEC-05.8  | `unsafe-inline`, `unsafe-eval`                                                                                                                                 | `apps/front`                                       | review |
| SEC-05.11 | A Dockerfile whose last stage has no `USER`, or `USER root` or `0`                                                                                             | `apps/*/Dockerfile`                                | error  |
| SEC-06.3  | `minimumReleaseAge` below 1440 or missing                                                                                                                      | `pnpm-workspace.yaml`                              | error  |
| SEC-06.5  | A dependency version `*`, `latest` or `x`                                                                                                                      | each `package.json`                                | error  |
| SEC-06.8  | A GitHub Action with no full commit SHA, a workflow with no `permissions`                                                                                      | `.github/workflows`                                | error  |
| SEC-06.10 | A `<script src="https://...">` without `integrity`                                                                                                             | `apps/front/src`                                   | error  |
| SEC-06.13 | An `.nvmrc` that is not an exact version, another major version in `engines.node` or `@types/node`, another Node.js or pnpm version in a Dockerfile            | `.nvmrc`, each `package.json`, `apps/*/Dockerfile` | error  |
| SEC-06.14 | No `.github/dependabot.yml`, no `npm` or `github-actions` entry, an `npm` cooldown below `minimumReleaseAge`, no `docker` entry for the folder of a Dockerfile | `.github/dependabot.yml`                           | error  |
| SEC-06.15 | A `FROM` image without `@sha256:`                                                                                                                              | `apps/*/Dockerfile`                                | error  |
| SEC-07.2  | A `NEXT_PUBLIC_` name with `SECRET`, `PRIVATE`, `PASSWORD`, `TOKEN` or `KEY`                                                                                   | whole repository                                   | error  |
| SEC-07.9  | A Dockerfile and no `.dockerignore`, or no `**/.env` or `**/.env.*` line in it                                                                                 | `.dockerignore`                                    | error  |
| SEC-07.4  | `Math.random(`                                                                                                                                                 | `apps/back/src`                                    | review |
| SEC-08.7  | `hostname: '**'` in the Next.js config                                                                                                                         | `apps/front`                                       | error  |
| SEC-09.6  | `new RegExp(` with a value that is not a text literal                                                                                                          | `apps`                                             | review |
| SEC-10.3  | An empty `catch` block                                                                                                                                         | `apps`                                             | error  |
| SEC-10.7  | `console.log(`, `console.debug(`                                                                                                                               | `apps/back/src`                                    | error  |

The exact patterns are in `scripts/security-check.mjs`. A correct line with a hit gets `// security-check-ignore SEC-xx.y: <reason>` on the line before it.

## 12. Security tests

- The security `http` tests of a module are in `apps/back/test/<name>.e2e-spec.ts`, with the other scenarios of the module. `describe` and `it` use the requirement and scenario names (`openspec/README.md` §7).
- Each `http` test builds the app with the shared helpers in `apps/back/test/helpers/`:

| Helper                     | Use                                                                                           | Rules                          |
| -------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------ |
| `createTestApp()`          | Builds `AppModule` and calls `configureApp(app)`, as `main.ts` does.                          | All `http` tests               |
| `crossSite(req)`           | Makes a supertest request look like a request from another site.                              | SEC-01.11, SEC-01.12, SEC-05.2 |
| `expectNoSecretKeys(body)` | Fails when a body has a key such as `password`, `passwordHash`, `token`, `secret` or `stack`. | SEC-02.4, SEC-10.1             |
| `expectSafeError(res)`     | Checks the `ErrorResponse` shape and that there is no stack trace.                            | SEC-05.5, SEC-10.1             |

The first login change adds `loginAs(app, user)` and two seed users A and B. Each user owns one object of each kind (SEC-01).

## 13. Review checklist

Answer each question for the diff. A "no" blocks the change.

1. Does each new route, resolver and Server Action check the session, or have `@Public()` with a reason? (SEC-01.3, SEC-01.7)
2. Does each query for user data filter by the owner? (SEC-01.1)
3. Does each input have a DTO or schema, and does Prisma get only copied fields? (SEC-02.1 to SEC-02.3)
4. Does each response return only the needed fields? (SEC-02.4)
5. Is there no raw SQL with outside values, no HTML outside `SafeHtml` and no unchecked URL in `href`? (SEC-03)
6. Is each new dependency needed, real and locked? (SEC-06)
7. Is there no secret in the code and no secret with `NEXT_PUBLIC_`? (SEC-07)
8. Does each outbound request use the allowlist, a timeout and a schema check? (SEC-08)
9. Does each list have a page-size limit? (SEC-09.2)
10. Do errors fail closed and hide internals, and do logs have no secrets? (SEC-10)
11. Does each security scenario of the spec have a test that failed first and passes now? (SEC-00.2)
12. Does each request that changes data use a method other than `GET`, a JSON body, and pass the cross-site guard? (SEC-01.10 to SEC-01.14)
13. Is no outside value used as an object key without a check? (SEC-03.12 to SEC-03.14)
14. Does a new session cookie have the `__Host-` name and a new ID at login? (SEC-04.9, SEC-04.11)

## 14. Sources

- [OWASP Top 10:2025](https://owasp.org/Top10/2025/0x00_2025-Introduction/) and [OWASP API Security Top 10:2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security): CSRF, XSS, clickjacking, cross-site leaks, prototype pollution, SSRF, subdomain takeover, session management, CSP, SRI
- [OWASP Next.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html), [OWASP GraphQL Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html), [Next.js data security](https://nextjs.org/docs/app/guides/data-security)
- [Prisma raw queries](https://www.prisma.io/docs/orm/prisma-client/using-raw-sql/raw-queries), [pnpm supply chain security](https://pnpm.io/supply-chain-security)
- Incidents: [CVE-2025-29927](https://jfrog.com/blog/cve-2025-29927-next-js-authorization-bypass/), [React2Shell](https://jfrog.com/blog/2025-55182-and-2025-66478-react2shell-all-you-need-to-know), [npm worm 2025](https://www.recordedfuture.com/blog/massive-malicious-npm-package-attack-threatens-software-supply-chains), [Veracode GenAI Code Security Report](https://www.veracode.com/press-release/ai-generated-code-poses-major-security-risks-in-nearly-half-of-all-development-tasks-veracode-research-reveals/)
