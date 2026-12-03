# Tasks — 261203-1044 Connection banner

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/connection-status.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Connection status" (except "Status on the Next server").
- [x] `apps/front/src/lib/connection-status.server.spec.ts` (NEW) — environment `node`. Scenario: "Status on the Next server".
- [x] `apps/front/src/components/connection-banner.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Connection banner". Wrap each change of the status in `act()`.
- [x] `apps/front/src/lib/api/server-status.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Server status of a call". Use the helpers of `apps/front/src/lib/api/test-utils.ts` and the fake timers of Vitest for the timeout. Mute `console.warn` and `console.error`.

Run the tests. They must fail for the expected reason: `connection-status.ts` and `connection-banner.tsx` do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/connection-status.ts` (NEW) — `ConnectionStatus`, `getConnectionStatus()`, `subscribeConnectionStatus()`, `setServerReachable()` (CB1, CB2, `design.md` §2).
- [ ] `apps/front/src/lib/api/client.ts` — call `setServerReachable()` at the end of a call, as in the table of `design.md` §2 (CB3).
- [ ] `apps/front/src/components/connection-banner.tsx` (NEW) — `ConnectionBanner` (CB4).
- [ ] `apps/front/src/app/layout.tsx` — render `<ConnectionBanner />` inside `Providers`, before `children` (CB5).
- [ ] `openspec/project.md` §3 — add the row `apps/front/src/lib/connection-status.ts` ("The connection status of the browser: online, offline, server unreachable").
- [ ] `docs/api-layer-client.md` §3.1 — add one line: the end of a call sets the server status (CB3).
- [ ] At the archive (README §9): add the requirements to `openspec/specs/front-error-ui/spec.md` and `openspec/specs/api-client/spec.md`.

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
