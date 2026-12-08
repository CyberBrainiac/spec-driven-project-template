# Tasks — 261208-1525 Editor settings

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `scripts/repo-config.test.mjs` — requirement "Editor settings" (EC4).

Run `pnpm test:scripts`. Expected failure: `.editorconfig` does not exist.

## 2. Code (step 5)

- [ ] NEW `.editorconfig` — the sections `[*]` and `[*.md]` (EC1–EC3).
- [ ] Run `pnpm format:md` and `pnpm --filter back exec prettier --check "src/**/*.ts" "test/**/*.ts"`. Check that Prettier changes no file (EC2).
- [ ] `openspec/project.md` §6, row "Line endings" — "LF (`.gitattributes`, `.editorconfig`)".
- [ ] At the archive (README §9): make `openspec/specs/repo-config/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm lint
```

## 4. Results

Not run yet.
