import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Compares the helper index docs/general-utility.md with the code
// (openspec change 261207-1427, HC1–HC4). The rules are in design.md §2 of that change.

const PAGE = 'docs/general-utility.md';
const UTILS = 'packages/shared/src/utils';
const INDEX = 'packages/shared/src/index.ts';

// The patterns of design.md §2.2.
const ROW = /^\|\s*`([A-Za-z_$][\w$]*)\(.*?`\s*\|\s*`([^`]+)`\s*\|/;
const EXPORT =
  /^export (?:async )?function ([A-Za-z_$][\w$]*)|^export const ([A-Za-z_$][\w$]*)\s*=/gm;
const EXPORT_LIST = /^export \{([^}]*)\}/gm;

/** Reads a file, or gives `undefined` when it does not exist. */
async function readText(root, file) {
  try {
    return await readFile(join(root, file), 'utf8');
  } catch {
    return undefined;
  }
}

/** The 1-based line of a character index in a text. */
function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

/** The exported functions and constants of a file: `{ name, line }` (HC3). */
function exportsOf(text) {
  return [...text.matchAll(EXPORT)].map((m) => ({
    name: m[1] ?? m[2],
    line: lineOf(text, m.index),
  }));
}

/** The rows of the page after the heading `## 4. Topics`: `{ name, file, line }` (HC2). */
function rowsOf(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith('## 4. Topics'));
  const rows = [];
  if (start < 0) return rows;
  for (let i = start + 1; i < lines.length; i++) {
    const m = ROW.exec(lines[i]);
    if (m) rows.push({ name: m[1], file: m[2], line: i + 1 });
  }
  return rows;
}

/** The names in the `export { ... }` lists of index.ts. `export type { ... }` does not count. */
function listedNames(text) {
  const names = new Set();
  for (const m of text.matchAll(EXPORT_LIST)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0];
      if (name) names.add(name);
    }
  }
  return names;
}

/** True when a `/** ... *\/` comment ends on the line before the export line. */
function hasJsdoc(lines, exportLine) {
  const before = lines[exportLine - 2]?.trim() ?? '';
  if (!before.endsWith('*/')) return false;
  for (let i = exportLine - 2; i >= 0; i--) {
    const line = lines[i].trim();
    if (line.startsWith('/**')) return true;
    if (line.startsWith('/*')) return false;
  }
  return false;
}

/** The helper files of packages/shared/src/utils: `<topic>.ts`, not `*.spec.ts` (HC4). */
async function helperFiles(root) {
  try {
    const entries = await readdir(join(root, UTILS), { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith('.ts'))
      .filter((e) => !e.name.endsWith('.spec.ts'))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/** Runs the rules of design.md §2.1 on the folder `root`. Gives `{ errors }` (HC1). */
export async function runHelpersCheck(root) {
  const errors = [];
  const rows = rowsOf((await readText(root, PAGE)) ?? '');

  // no-function: each row needs its file and its export.
  for (const row of rows) {
    const text = await readText(root, row.file);
    const found = text !== undefined && exportsOf(text).some((e) => e.name === row.name);
    if (!found)
      errors.push({
        rule: 'no-function',
        file: PAGE,
        line: row.line,
        name: row.name,
      });
  }

  const listed = listedNames((await readText(root, INDEX)) ?? '');
  for (const name of await helperFiles(root)) {
    const file = `${UTILS}/${name}`;
    const text = await readText(root, file);
    const lines = text.split(/\r?\n/);

    const spec = await readText(root, file.replace(/\.ts$/, '.spec.ts'));
    if (spec === undefined) errors.push({ rule: 'no-test', file, line: 1, name });

    for (const { name: fn, line } of exportsOf(text)) {
      if (!rows.some((row) => row.name === fn && row.file === file))
        errors.push({ rule: 'no-row', file, line, name: fn });
      if (!hasJsdoc(lines, line))
        errors.push({ rule: 'no-jsdoc', file, line, name: fn });
      if (!listed.has(fn))
        errors.push({ rule: 'no-export', file, line, name: fn });
    }
  }
  return { errors };
}

// The CLI (design.md §2.3).
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { errors } = await runHelpersCheck(process.cwd());
  for (const e of errors)
    console.log(`ERROR ${e.rule} ${e.file}:${e.line} ${e.name}`);
  console.log(`${errors.length} error(s)`);
  process.exitCode = errors.length > 0 ? 1 : 0;
}
