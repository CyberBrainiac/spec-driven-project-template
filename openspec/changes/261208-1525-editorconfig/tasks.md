# Tasks — 261208-1525 Editor settings

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `scripts/repo-config.test.mjs` — requirement "Editor settings" (EC4).

Run `pnpm test:scripts`. Expected failure: `.editorconfig` does not exist.

## 2. Code (step 5)

- [x] NEW `.editorconfig` — the sections `[*]` and `[*.md]` (EC1–EC3).
- [x] Run `pnpm format:md` and `pnpm --filter back exec prettier --check "src/**/*.ts" "test/**/*.ts"`. Check that Prettier changes no file (EC2).
- [x] `openspec/project.md` §6, row "Line endings" — "LF (`.gitattributes`, `.editorconfig`)".
- [ ] At the archive (README §9): make `openspec/specs/repo-config/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm lint
```

## 4. Results

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: the 3 scenarios of "Editor settings" failed, because `.editorconfig` did not exist.
- The test reads the keys of each section, so a comment that names `max_line_length` is not a finding.
- `pnpm format:md`, and `prettier --check` on the back and front sources, changed no file (EC2).
- Pass: `pnpm test:scripts` (38), `pnpm lint`.
