# Tasks — 261208-1520 Client IP address behind a proxy

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/http-security.e2e-spec.ts` — requirement "Client IP address behind a proxy". Set `TRUST_PROXY` with `vi.stubEnv()` before `createTestApp()`. Build a new app for each scenario, so that each scenario starts with an empty rate limit.
- [x] `apps/back/src/common/config/env.spec.ts` — requirement "Trusted proxy variable".

Run `pnpm --filter back test:e2e http-security` and `pnpm --filter back test env`. Expected failures:

- "Clients behind one proxy have separate limits": the back app returns `429`, because it counts the address `127.0.0.1`.
- "Trusted proxy variable": the result has no `TRUST_PROXY`.

The two scenarios that expect `429` pass before the code. They protect the default.

## 2. Code (step 5)

- [ ] `apps/back/src/common/config/env.ts` — `TRUST_PROXY` in the schema (TP3).
- [ ] `apps/back/src/configure-app.ts` — the Express setting `trust proxy` (TP4).
- [ ] `apps/back/.env.example` — `TRUST_PROXY=` with a comment: the number of proxies in front of the back app.
- [ ] `docs/security.md` §9 — row SEC-09.8 (TP6). §0.7 — row of change `261208-1520`: area "Back app: client IP address behind a proxy", rules "SEC-09.8".
- [ ] `openspec/project.md` §8 — row `TRUST_PROXY` (back, `0`).
- [ ] At the archive (README §9): add the requirements to `openspec/specs/http-security/spec.md` and `openspec/specs/back-config/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Not run yet.
