# Design — 261208-1525 Editor settings

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                          | Reason                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| EC1 | `.editorconfig` has `root = true` and a section `[*]` with `charset = utf-8`, `end_of_line = lf`, `indent_style = space`, `indent_size = 2`, `insert_final_newline = true` and `trim_trailing_whitespace = true`. | These are the settings of `.gitattributes` (`eol=lf`) and of Prettier (2 spaces, final line end). WebStorm reads `.editorconfig` with no plugin.    |
| EC2 | No `max_line_length`.                                                                                                                                                                                             | Prettier reads `max_line_length` of `.editorconfig` as `printWidth`. A value there can change the format of the code.                               |
| EC3 | A section `[*.md]` with `trim_trailing_whitespace = false`.                                                                                                                                                       | Two spaces at the end of a line are a line break in Markdown.                                                                                       |
| EC4 | NEW `scripts/repo-config.test.mjs` (`node:test`) reads `.editorconfig`, `.gitattributes` and the `.prettierrc` files. `pnpm test:scripts` runs it, and CI runs `pnpm test:scripts`.                               | A later edit of one file must not make the editor and Prettier write different files. A test with no dependency fits the other tests of `scripts/`. |

## 2. Sources

- EditorConfig: https://editorconfig.org
- Prettier and EditorConfig: https://prettier.io/docs/configuration#editorconfig
