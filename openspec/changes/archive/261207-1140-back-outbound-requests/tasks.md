# Tasks — 261207-1140 Back app: outbound requests

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Use the fake timers of Vitest for the time limit and the rate limit.

- [x] `apps/back/src/common/outbound/address-check.spec.ts` (NEW) — `isPrivateAddress()` for each range of `design.md` §2.1, and `false` for `93.184.216.34` and `2606:2800:220:1::`. It is part of the scenario "Fetch to a private address is refused".
- [x] `apps/back/src/common/outbound/safe-fetch.spec.ts` (NEW) — requirements "Allowed hosts only", "No private address", "Checked redirects", "Time and size limits", "Checked response shape", and the first scenario of "Log and rate limit of outbound requests". Spy on `Logger.prototype.log`.
- [x] `apps/back/src/common/outbound/test-utils.ts` (NEW) — the fakes `HOSTS`, `fakeLookup()`, `fakeTransport()`, `response()`.
- [x] `apps/back/src/common/outbound/host-limiter.spec.ts` (NEW) — scenario "Requests to one host wait for the limit".

Run the tests. They must fail for the expected reason: the files of `common/outbound/` do not exist.

## 2. Code (step 5)

- [x] `apps/back/src/common/outbound/allowed-hosts.ts` (NEW) — `AllowedHost`, `ALLOWED_HOSTS` (empty) (OR1).
- [x] `apps/back/src/common/outbound/address-check.ts` (NEW) — `isPrivateAddress()` (OR2, `design.md` §2.1).
- [x] `apps/back/src/common/outbound/outbound-request.error.ts` (NEW) — `OutboundRequestError` (OR8).
- [x] `apps/back/src/common/outbound/host-limiter.ts` (NEW) — `HostLimiter` (OR7).
- [x] `apps/back/src/common/outbound/safe-fetch.ts` (NEW) — `createSafeFetch()`, `safeFetch()`, `fetchJson()` (OR2–OR6, `design.md` §2.2).
- [x] `apps/back/tsconfig.build.json` — the build skips `**/test-utils.ts`.
- [x] `apps/back/src/common/outbound/index.ts` (NEW) — exports `safeFetch`, `fetchJson`, `OutboundRequestError`, `ALLOWED_HOSTS`.
- [x] `openspec/project.md` §3 — add the row `apps/back/src/common/outbound/` ("Outbound requests to job platforms: `safeFetch()`, `fetchJson()`, `ALLOWED_HOSTS`"). §6 — add the row "Calls to other servers: use `safeFetch()` or `fetchJson()` of `common/outbound`. Do not call `fetch` or `https` directly. Add the host to `ALLOWED_HOSTS`."
- [x] `openspec/README.md` §10 — add **Outbound request** ("A request that the back app sends to another server, for example a job platform. (NEW in change `261207-1140`)"), **Allowed host** ("A host in `ALLOWED_HOSTS`. The back app sends outbound requests only to it. (NEW in change `261207-1140`)") and **Private address** ("An IP address of a local or internal network, in the ranges of change `261207-1140`. (NEW in change `261207-1140`)").
- [x] At the archive (README §9): make `openspec/specs/outbound-requests/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: the 3 test files did not load, because the files of `common/outbound/` did not exist.

After the code: `pnpm --filter back test` passed (114 tests, 46 of them in `common/outbound/`). `pnpm build` and `pnpm lint` passed. The time limit starts when the first request of the call gets its place in the host queue, so a wait in the queue does not count. The cloud test machine has no DNS, so no request went to a real platform: the default transport (`node:https` with the fixed `lookup`) is first used by the first platform change.

Security review checklist (`docs/security.md` §13): no route or input. No new dependency (`node:https`, `node:net`, `zod` of change `261207-1139`). Each outbound request uses the allowlist, HTTPS, the private address check, a timeout, a size limit and a schema check (SEC-08). The log line has no query string and no headers (SEC-10.6). The refusal reason stays in the log: the client gets only `502 EXTERNAL_API_ERROR`.
