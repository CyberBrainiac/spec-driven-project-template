import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runHelpersCheck } from './helpers-check.mjs';

// Tests of change 261207-1427. Names come from
// openspec/changes/261207-1427-helper-index-check/specs/helper-index/spec.md.

const SCRIPT = fileURLToPath(new URL('./helpers-check.mjs', import.meta.url));
const REPO = dirname(dirname(SCRIPT));
const HELPER = 'packages/shared/src/utils/string.ts';
const PAGE = 'docs/general-utility.md';

const ROW_TO_SLUG = `| \`toSlug(text)\` | \`${HELPER}\` | Changes a text to lower-case words with hyphens (slug). |`;

/** The files of "the correct folder" of the delta. */
function correctFiles() {
  return {
    [HELPER]: [
      '/** Changes a text to lower-case words with hyphens (slug). */',
      'export function toSlug(text: string): string {',
      "  return text.trim().toLowerCase().replace(/\\s+/g, '-');",
      '}',
      '',
    ].join('\n'),
    'packages/shared/src/utils/string.spec.ts':
      "it('slug', () => expect(toSlug('A b')).toBe('a-b'));\n",
    'packages/shared/src/index.ts':
      "export { toSlug } from './utils/string.js';\n",
    [PAGE]: page([ROW_TO_SLUG]),
  };
}

/** The helper index page with these rows under `## 4. Topics`. */
function page(rows) {
  return [
    '# General utilities',
    '',
    '## 4. Topics',
    '',
    '| Function | File | What it does |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

const folders = [];
after(async () => {
  for (const folder of folders)
    await rm(folder, { recursive: true, force: true });
});

/** Makes a temporary folder with the files. A value of `undefined` leaves the file out. */
async function makeFolder(files) {
  const root = await mkdtemp(join(tmpdir(), 'helpers-check-'));
  folders.push(root);
  for (const [file, text] of Object.entries(files)) {
    if (text === undefined) continue;
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), text);
  }
  return root;
}

/** The errors of the check on a temporary folder with the files. */
async function errorsOf(files) {
  const { errors } = await runHelpersCheck(await makeFolder(files));
  return errors;
}

describe('Rows of the helper index', () => {
  it('Correct helper passes', async () => {
    assert.deepEqual(await errorsOf(correctFiles()), []);
  });

  it('Shared helper without a row is an error', async () => {
    const errors = await errorsOf({ ...correctFiles(), [PAGE]: page([]) });

    assert.deepEqual(errors, [
      { rule: 'no-row', file: HELPER, line: 2, name: 'toSlug' },
    ]);
  });

  it('Row of a missing function is an error', async () => {
    const rowTrimAll = `| \`trimAll(text)\` | \`${HELPER}\` | Removes the spaces. |`;
    const errors = await errorsOf({
      ...correctFiles(),
      [PAGE]: page([ROW_TO_SLUG, rowTrimAll]),
    });

    // The row of trimAll is line 8 of the page.
    assert.deepEqual(errors, [
      { rule: 'no-function', file: PAGE, line: 8, name: 'trimAll' },
    ]);
  });

  it('Row of a missing file is an error', async () => {
    const rowWait =
      '| `wait(ms)` | `apps/front/src/lib/wait.ts` | Resolves after `ms`. |';
    const errors = await errorsOf({
      ...correctFiles(),
      [PAGE]: page([ROW_TO_SLUG, rowWait]),
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].rule, 'no-function');
    assert.equal(errors[0].name, 'wait');
  });

  it('App helper needs only a correct row', async () => {
    const rowWait =
      '| `wait(ms)` | `apps/front/src/lib/time.ts` | Resolves after `ms`. |';
    const errors = await errorsOf({
      ...correctFiles(),
      'apps/front/src/lib/time.ts':
        'export function wait(ms: number) {\n  return ms;\n}\n',
      [PAGE]: page([ROW_TO_SLUG, rowWait]),
    });

    assert.deepEqual(errors, []);
  });
});

describe('Rules of shared helpers', () => {
  it('Shared helper without a JSDoc summary is an error', async () => {
    const files = correctFiles();
    files[HELPER] = files[HELPER].replace(
      /^\/\*\*.*\*\/$/m,
      '// Slug helper.',
    );

    assert.deepEqual(await errorsOf(files), [
      { rule: 'no-jsdoc', file: HELPER, line: 2, name: 'toSlug' },
    ]);
  });

  it('Shared helper missing from index.ts is an error', async () => {
    const errors = await errorsOf({
      ...correctFiles(),
      'packages/shared/src/index.ts': '',
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].rule, 'no-export');
    assert.equal(errors[0].file, HELPER);
    assert.equal(errors[0].name, 'toSlug');
  });

  it('Shared helper file without a test file is an error', async () => {
    const errors = await errorsOf({
      ...correctFiles(),
      'packages/shared/src/utils/string.spec.ts': undefined,
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].rule, 'no-test');
    assert.equal(errors[0].file, HELPER);
    assert.equal(errors[0].line, 1);
  });
});

describe('Helpers check command', () => {
  it('Error stops the helpers check', async () => {
    const cwd = await makeFolder({ ...correctFiles(), [PAGE]: page([]) });

    const { stdout, exitCode } = await new Promise((resolve) => {
      execFile(process.execPath, [SCRIPT], { cwd }, (error, out) =>
        resolve({ stdout: out, exitCode: error?.code ?? 0 }),
      );
    });

    assert.match(
      stdout,
      /^ERROR no-row packages\/shared\/src\/utils\/string\.ts:2 toSlug$/m,
    );
    assert.equal(exitCode, 1);
  });

  it('Repository passes the helpers check', async () => {
    const { errors } = await runHelpersCheck(REPO);

    assert.deepEqual(errors, []);
  });
});
