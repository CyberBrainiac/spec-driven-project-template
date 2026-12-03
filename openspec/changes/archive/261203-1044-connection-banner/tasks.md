# Tasks — 261203-1044 Connection banner

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/connection-status.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Connection status" (except "Status on the Next server").
- [x] `apps/front/src/lib/connection-status.server.spec.ts` (NEW) — environment `node`. Scenario: "Status on the Next server".
- [x] `apps/front/src/components/connection-banner.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Connection banner". Wrap each change of the status in `act()`.
- [x] `apps/front/src/lib/api/server-status.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Server status of a call". Use the helpers of `apps/front/src/lib/api/test-utils.ts` and the fake timers of Vitest for the timeout. Mute `console.warn` and `console.error`.

Run the tests. They must fail for the expected reason: `connection-status.ts` and `connection-banner.tsx` do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/lib/connection-status.ts` (NEW) — `ConnectionStatus`, `getConnectionStatus()`, `subscribeConnectionStatus()`, `setServerReachable()` (CB1, CB2, `design.md` §2).
- [x] `apps/front/src/lib/api/client.ts` — call `setServerReachable()` at the end of a call, as in the table of `design.md` §2 (CB3).
- [x] `apps/front/src/components/connection-banner.tsx` (NEW) — `ConnectionBanner` (CB4).
- [x] `apps/front/src/app/layout.tsx` — render `<ConnectionBanner />` inside `Providers`, before `children` (CB5).
- [x] `openspec/project.md` §3 — add the row `apps/front/src/lib/connection-status.ts` ("The connection status of the browser: online, offline, server unreachable").
- [x] `docs/api-layer-client.md` §3.1 — add one line: the end of a call sets the server status (CB3).
- [x] At the archive (README §9): add the requirements to `openspec/specs/front-error-ui/spec.md` and `openspec/specs/api-client/spec.md`.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: the 4 test files did not load, because `connection-status.ts` and `connection-banner.tsx` did not exist.

After the code: `pnpm --filter front test` passed (20 files, 107 tests), `pnpm build` and `pnpm lint` passed. Manual check with `next start` and Chromium: the home page had no banner. Offline mode showed "You are offline. Some data can be old.", and online mode removed it. A temporary page (not committed) with a query to the stopped back app showed "Cannot reach the server. Try again later." in the banner and in the error block.

Security review checklist (`docs/security/guide.md` §13): no route, input, dependency, secret or outbound request. The server flag is browser state only (CB2).
