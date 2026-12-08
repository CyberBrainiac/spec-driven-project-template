import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// Tests of change 261208-1525. Names come from
// openspec/changes/261208-1525-editorconfig/specs/repo-config/spec.md.

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFile(join(REPO, file), 'utf8');

/** The key = value pairs of each section of an .editorconfig text. */
function sections(text) {
  const result = { '': {} };
  let current = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) continue;
    const header = /^\[(.+)\]$/.exec(line);
    if (header) {
      current = header[1];
      result[current] = {};
      continue;
    }
    const [key, ...value] = line.split('=');
    result[current][key.trim()] = value.join('=').trim();
  }
  return result;
}

describe('Editor settings', () => {
  it('Editor line ends agree with Git', async () => {
    const editor = sections(await read('.editorconfig'));
    const git = await read('.gitattributes');

    assert.equal(editor['*'].end_of_line, 'lf');
    assert.match(git, /\beol=lf\b/);
  });

  it('Editor indent agrees with Prettier', async () => {
    const editor = sections(await read('.editorconfig'));

    assert.equal(editor['*'].indent_style, 'space');
    assert.equal(editor['*'].indent_size, '2');
    for (const file of ['.prettierrc', 'apps/back/.prettierrc']) {
      const prettier = JSON.parse(await read(file));
      assert.notEqual(prettier.useTabs, true, file);
      assert.ok([undefined, 2].includes(prettier.tabWidth), file);
    }
    for (const section of Object.values(editor)) {
      assert.equal(section.max_line_length, undefined);
    }
  });

  it('Markdown keeps the spaces at the end of a line', async () => {
    const editor = sections(await read('.editorconfig'));

    assert.equal(editor['*.md'].trim_trailing_whitespace, 'false');
  });
});
