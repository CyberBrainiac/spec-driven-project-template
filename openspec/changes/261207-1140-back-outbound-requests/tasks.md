# Tasks — 261207-1140 Back app: outbound requests

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Use the fake timers of Vitest for the time limit and the rate limit.

- [x] `apps/back/src/common/outbound/address-check.spec.ts` (NEW) — `isPrivateAddress()` for each range of `design.md` §2.1, and `false` for `93.184.216.34` and `2606:2800:220:1::`. It is part of the scenario "Fetch to a private address is refused".
- [x] `apps/back/src/common/outbound/safe-fetch.spec.ts` (NEW) — requirements "Allowed hosts only", "No private address", "Checked redirects", "Time and size limits", "Checked response shape", and the first scenario of "Log and rate limit of outbound requests". Spy on `Logger.prototype.log`.
- [x] `apps/back/src/common/outbound/test-utils.ts` (NEW) — the fakes `HOSTS`, `fakeLookup()`, `fakeTransport()`, `response()`.
- [x] `apps/back/src/common/outbound/host-limiter.spec.ts` (NEW) — scenario "Requests to one host wait for the limit".

Run the tests. They must fail for the expected reason: the files of `common/outbound/` do not exist.

## 2. Code (step 5)

- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` (NEW) — `AllowedHost`, `ALLOWED_HOSTS` (empty) (OR1).
- [ ] `apps/back/src/common/outbound/address-check.ts` (NEW) — `isPrivateAddress()` (OR2, `design.md` §2.1).
- [ ] `apps/back/src/common/outbound/outbound-request.error.ts` (NEW) — `OutboundRequestError` (OR8).
- [ ] `apps/back/src/common/outbound/host-limiter.ts` (NEW) — `HostLimiter` (OR7).
- [ ] `apps/back/src/common/outbound/safe-fetch.ts` (NEW) — `createSafeFetch()`, `safeFetch()`, `fetchJson()` (OR2–OR6, `design.md` §2.2).
- [ ] `apps/back/src/common/outbound/index.ts` (NEW) — exports `safeFetch`, `fetchJson`, `OutboundRequestError`, `ALLOWED_HOSTS`.
- [ ] `openspec/project.md` §3 — add the row `apps/back/src/common/outbound/` ("Outbound requests to job platforms: `safeFetch()`, `fetchJson()`, `ALLOWED_HOSTS`"). §6 — add the row "Calls to other servers: use `safeFetch()` or `fetchJson()` of `common/outbound`. Do not call `fetch` or `https` directly. Add the host to `ALLOWED_HOSTS`."
- [ ] `openspec/README.md` §10 — add **Outbound request** ("A request that the back app sends to another server, for example a job platform. (NEW in change `261207-1140`)"), **Allowed host** ("A host in `ALLOWED_HOSTS`. The back app sends outbound requests only to it. (NEW in change `261207-1140`)") and **Private address** ("An IP address of a local or internal network, in the ranges of change `261207-1140`. (NEW in change `261207-1140`)").
- [ ] At the archive (README §9): make `openspec/specs/outbound-requests/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
