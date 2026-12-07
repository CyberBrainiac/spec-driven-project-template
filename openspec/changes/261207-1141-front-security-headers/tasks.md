# Tasks — 261207-1141 Front app: security headers

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/security-headers.spec.ts` (NEW) — requirements "Security headers of the front app", "No framework header". Import the config with `import nextConfig from '../../next.config'`.

Run the tests. They must fail for the expected reason: `security-headers.ts` does not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/security-headers.ts` (NEW) — `SECURITY_HEADERS` (FH1, FH2, `design.md` §2).
- [ ] `apps/front/next.config.ts` — `poweredByHeader: false` and `headers()` (FH3). Do not set `images.remotePatterns` (FH4).
- [ ] Run `pnpm --filter front build` and `pnpm --filter front start`. Check with `curl -I http://localhost:3001/` that the response has the headers and no `X-Powered-By`.
- [ ] `openspec/project.md` §3 — add the row `apps/front/src/lib/security-headers.ts` ("The security headers of each response, used by `next.config.ts`").
- [ ] At the archive (README §9): make `openspec/specs/front-security/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
