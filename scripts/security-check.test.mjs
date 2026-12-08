import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runChecks } from './security-check.mjs';

// Tests of change 261207-1144. Names come from
// openspec/changes/261207-1144-security-static-checks/specs/security-checks/spec.md.

const SCRIPT = fileURLToPath(new URL('./security-check.mjs', import.meta.url));
const REPO = dirname(dirname(SCRIPT));

/** The check table of design.md §2.1: rule, file in the scope, result, bad and good example. */
const ROWS = [
  [
    'SEC-00.5',
    'apps/back/src/main.ts',
    'error',
    'app.useGlobalPipes(new ValidationPipe());',
    'configureApp(app);',
  ],
  ['SEC-01.3', 'apps/back/src/a.ts', 'review', '@Public()', '@Get()'],
  [
    'SEC-01.14',
    'apps/front/next.config.ts',
    'review',
    "serverActions: { allowedOrigins: ['a.example'] }",
    'poweredByHeader: false',
  ],
  [
    'SEC-02.2',
    'apps/back/src/a.ts',
    'error',
    'create(@Body() body: any)',
    'create(@Body() dto: CreateContactDto)',
  ],
  [
    'SEC-02.3',
    'apps/back/src/a.ts',
    'error',
    'create({ data: body })',
    'create({ data: { name: dto.name } })',
  ],
  [
    'SEC-03.2',
    'apps/back/src/a.ts',
    'review',
    'prisma.$queryRawUnsafe(sql)',
    'prisma.$queryRaw`SELECT 1`',
  ],
  [
    'SEC-03.5',
    'apps/front/src/a.tsx',
    'error',
    '<div dangerouslySetInnerHTML={{ __html: x }} />',
    '<SafeHtml html={x} />',
  ],
  [
    'SEC-03.8',
    'apps/back/src/a.ts',
    'review',
    "import { exec } from 'node:child_process';",
    'const a = 1;',
  ],
  ['SEC-03.9', 'apps/back/src/a.ts', 'error', 'eval(code)', 'JSON.parse(text)'],
  [
    'SEC-03.12',
    'apps/back/src/a.ts',
    'review',
    'obj.__proto__ = x',
    'const t = { __proto__: null };',
  ],
  [
    'SEC-03.14',
    'apps/back/src/a.ts',
    'review',
    'for (const k in obj) {}',
    'for (const k of Object.keys(obj)) {}',
  ],
  [
    'SEC-04.6',
    'apps/front/src/a.ts',
    'error',
    "localStorage.setItem('accessToken', t)",
    "localStorage.setItem('theme', t)",
  ],
  [
    'SEC-05.2',
    'apps/back/src/a.ts',
    'error',
    "enableCors({ origin: '*' })",
    'enableCors({ origin: [env.CORS_ORIGIN] })',
  ],
  [
    'SEC-05.7',
    'apps/back/src/a.ts',
    'error',
    '{ rejectUnauthorized: false }',
    '{ timeout: 1000 }',
  ],
  [
    'SEC-05.8',
    'apps/front/src/a.ts',
    'review',
    `"script-src 'unsafe-inline'"`,
    `"script-src 'self'"`,
  ],
  [
    'SEC-06.10',
    'apps/front/src/a.tsx',
    'error',
    '<script src="https://cdn.example/a.js"></script>',
    '<script src="https://cdn.example/a.js" integrity="sha384-x" crossOrigin="anonymous"></script>',
  ],
  [
    'SEC-07.2',
    'apps/front/src/a.ts',
    'error',
    'NEXT_PUBLIC_API_KEY',
    'NEXT_PUBLIC_API_URL',
  ],
  [
    'SEC-07.4',
    'apps/back/src/a.ts',
    'review',
    'Math.random()',
    'crypto.randomUUID()',
  ],
  [
    'SEC-08.7',
    'apps/front/next.config.ts',
    'error',
    "{ hostname: '**' }",
    "{ hostname: 'img.jobs.example' }",
  ],
  [
    'SEC-09.6',
    'apps/back/src/a.ts',
    'review',
    'new RegExp(input)',
    "new RegExp('^a$')",
  ],
  [
    'SEC-10.3',
    'apps/back/src/a.ts',
    'error',
    'try { a(); } catch {}',
    'try { a(); } catch (e) { log(e); }',
  ],
  [
    'SEC-10.7',
    'apps/back/src/a.ts',
    'error',
    'console.log(x)',
    'this.logger.log(x)',
  ],
];

const folders = [];

/** A new temporary folder with the files of `files` (path -> text). */
async function folderWith(files) {
  const root = await mkdtemp(join(tmpdir(), 'security-check-'));
  folders.push(root);
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  }
  return root;
}

/** The findings of one rule in the errors and the review hits. */
function findingsOf(result, rule) {
  return {
    errors: result.errors.filter((f) => f.rule === rule),
    reviews: result.reviews.filter((f) => f.rule === rule),
  };
}

/** Runs the CLI in `cwd`. Gives the output and the exit code. */
async function runCli(cwd) {
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [SCRIPT], {
      cwd,
    });
    return { stdout, code: 0 };
  } catch (error) {
    return { stdout: error.stdout, code: error.code };
  }
}

after(async () => {
  await Promise.all(
    folders.map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe('Security checks of the code', () => {
  it('Each check finds its bad example', async () => {
    for (const [rule, file, result, bad] of ROWS) {
      const root = await folderWith({ [file]: `${bad}\n` });

      const found = findingsOf(await runChecks(root), rule);

      const list = result === 'error' ? found.errors : found.reviews;
      const other = result === 'error' ? found.reviews : found.errors;
      assert.equal(list.length, 1, `${rule}: ${bad}`);
      assert.equal(other.length, 0, `${rule}: ${bad}`);
      assert.deepEqual(list[0], { rule, file, line: 1, text: bad });
    }
  });

  it('No check finds its good example', async () => {
    const files = {};
    for (const [, file, , , good] of ROWS) {
      files[file] = `${files[file] ?? ''}${good}\n`;
    }
    const root = await folderWith(files);

    const result = await runChecks(root);

    assert.deepEqual(result, { errors: [], reviews: [] });
  });

  it('Each config check finds a wrong value', async () => {
    const root = await folderWith({
      'pnpm-workspace.yaml': 'packages:\n  - "apps/*"\nminimumReleaseAge: 60\n',
      'package.json': JSON.stringify({ dependencies: { a: 'latest' } }),
      '.github/workflows/ci.yml':
        'on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n',
      'apps/back/package.json': JSON.stringify({
        scripts: { start: 'nest start' },
      }),
    });

    const result = await runChecks(root);

    const rules = new Set(result.errors.map((f) => f.rule));
    for (const rule of ['SEC-06.3', 'SEC-06.5', 'SEC-06.8', 'SEC-03.15']) {
      assert.ok(rules.has(rule), rule);
    }
  });

  it('Test files are skipped', async () => {
    const root = await folderWith({
      'apps/back/src/a.spec.ts': 'console.log(x)\n',
      'apps/back/test/a.e2e-spec.ts': 'console.log(x)\n',
    });

    assert.deepEqual(await runChecks(root), { errors: [], reviews: [] });
  });
});

describe('Ignore comment', () => {
  it('Ignore comment with a reason skips a line', async () => {
    const root = await folderWith({
      'apps/back/src/a.ts':
        '// security-check-ignore SEC-10.3: the stream is closed already\ntry { s.close(); } catch {}\n',
    });

    const found = findingsOf(await runChecks(root), 'SEC-10.3');

    assert.deepEqual(found, { errors: [], reviews: [] });
  });

  it('Ignore comment without a reason is an error', async () => {
    const root = await folderWith({
      'apps/back/src/a.ts':
        '// security-check-ignore SEC-10.3\ntry { s.close(); } catch {}\n',
    });

    const found = findingsOf(await runChecks(root), 'SEC-00.4');

    assert.equal(found.errors.length, 1);
  });
});

describe('Check command', () => {
  it('Error stops the check', async () => {
    const root = await folderWith({ 'apps/back/src/a.ts': 'eval(code)\n' });

    const { stdout, code } = await runCli(root);

    assert.match(stdout, /ERROR SEC-03\.9 apps\/back\/src\/a\.ts:1/);
    assert.equal(code, 1);
  });

  it('Review hit does not stop the check', async () => {
    const root = await folderWith({ 'apps/back/src/a.ts': 'Math.random()\n' });

    const { stdout, code } = await runCli(root);

    assert.match(stdout, /REVIEW SEC-07\.4/);
    assert.equal(code, 0);
  });

  it('Repository passes the check', async () => {
    const result = await runChecks(REPO);

    assert.deepEqual(result.errors, []);
    // The repository root has the file of SS7.
    assert.match(
      await readFile(join(REPO, 'pnpm-workspace.yaml'), 'utf8'),
      /minimumReleaseAge/,
    );
  });
});

// Tests of change 261207-1145. Names come from
// openspec/changes/261207-1145-ci-supply-chain/specs/security-checks/spec.md.

const GOOD_CI = [
  'on: push',
  'permissions:',
  '  contents: read',
  'jobs:',
  '  a:',
  '    runs-on: ubuntu-latest',
  '    steps:',
  '      - run: pnpm install --frozen-lockfile',
  '      - run: pnpm audit --audit-level high',
  '      - run: ./gitleaks git --redact --exit-code 1',
  '',
].join('\n');
const GOOD_WORKSPACE = 'minimumReleaseAge: 1440\nstrictDepBuilds: true\n';

/** The errors of `runChecks()` for a folder with this CI file and workspace file. */
async function ciErrors(ci, workspace = GOOD_WORKSPACE) {
  const root = await folderWith({
    '.github/workflows/ci.yml': ci,
    'pnpm-workspace.yaml': workspace,
  });
  return (await runChecks(root)).errors;
}

describe('CI config checks', () => {
  it('Install without the lockfile is an error (SEC-06.2)', async () => {
    const ci = GOOD_CI.replace(
      'pnpm install --frozen-lockfile',
      'pnpm install',
    );

    const errors = (await ciErrors(ci)).filter((f) => f.rule === 'SEC-06.2');

    assert.equal(errors.length, 1);
    assert.equal(errors[0].line, 8);
  });

  it('Missing audit is an error (SEC-06.6)', async () => {
    const ci = GOOD_CI.replace(
      '      - run: pnpm audit --audit-level high\n',
      '',
    );

    const errors = await ciErrors(ci);

    assert.ok(errors.some((f) => f.rule === 'SEC-06.6'));
  });

  it('Missing secret scan is an error (SEC-07.1)', async () => {
    const ci = GOOD_CI.replace(
      '      - run: ./gitleaks git --redact --exit-code 1\n',
      '',
    );

    const errors = await ciErrors(ci);

    assert.ok(errors.some((f) => f.rule === 'SEC-07.1'));
  });

  it('Unreviewed install scripts are an error (SEC-06.4)', async () => {
    const errors = await ciErrors(GOOD_CI, 'minimumReleaseAge: 1440\n');

    assert.ok(errors.some((f) => f.rule === 'SEC-06.4'));
  });

  it('CI workflow of the repository passes (SEC-06.8)', async () => {
    await readFile(join(REPO, '.github/workflows/ci.yml'), 'utf8');

    const { errors } = await runChecks(REPO);

    const rules = ['SEC-06.2', 'SEC-06.4', 'SEC-06.6', 'SEC-06.8', 'SEC-07.1'];
    assert.deepEqual(
      errors.filter((f) => rules.includes(f.rule)),
      [],
    );
  });
});

// Tests of change 261208-1414. Names come from
// openspec/changes/261208-1414-node-26-lts/specs/security-checks/spec.md.

/** The errors of SEC-06.13 for a folder with these files. */
async function versionErrors(files) {
  const root = await folderWith(files);
  return (await runChecks(root)).errors.filter((f) => f.rule === 'SEC-06.13');
}

describe('Node.js version checks', () => {
  it('Version range in .nvmrc is an error (SEC-06.13)', async () => {
    const errors = await versionErrors({ '.nvmrc': '26\n' });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, '.nvmrc');
  });

  it('Old engines range is an error (SEC-06.13)', async () => {
    const errors = await versionErrors({
      '.nvmrc': '26.14.0\n',
      'package.json': JSON.stringify({ engines: { node: '>=24 <25' } }),
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, 'package.json');
  });

  it('Old Node.js types are an error (SEC-06.13)', async () => {
    const errors = await versionErrors({
      '.nvmrc': '26.14.0\n',
      'apps/back/package.json': JSON.stringify({
        devDependencies: { '@types/node': '^24.0.0' },
      }),
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, 'apps/back/package.json');
  });

  it('Matching Node.js versions pass (SEC-06.13)', async () => {
    const errors = await versionErrors({
      '.nvmrc': '26.14.0\n',
      'package.json': JSON.stringify({ engines: { node: '>=26 <27' } }),
      'apps/back/package.json': JSON.stringify({
        devDependencies: { '@types/node': '^26.0.0' },
      }),
    });

    assert.deepEqual(errors, []);
  });

  it('No .nvmrc gives no version error (SEC-06.13)', async () => {
    const errors = await versionErrors({
      'package.json': JSON.stringify({ engines: { node: '>=24 <25' } }),
    });

    assert.deepEqual(errors, []);
  });

  // Change 261208-1526.
  it('Other Node.js version in a Dockerfile is an error (SEC-06.13)', async () => {
    const errors = await versionErrors({
      '.nvmrc': '26.14.0\n',
      'apps/back/Dockerfile': `FROM node:26.13.0-slim@sha256:${'a'.repeat(64)} AS base\n`,
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, 'apps/back/Dockerfile');
  });

  it('Other pnpm version in a Dockerfile is an error (SEC-06.13)', async () => {
    const errors = await versionErrors({
      '.nvmrc': '26.14.0\n',
      'package.json': JSON.stringify({ packageManager: 'pnpm@10.28.0' }),
      'apps/back/Dockerfile': [
        `FROM node:26.14.0-slim@sha256:${'a'.repeat(64)} AS base`,
        'RUN npm install -g pnpm@10.27.0',
      ].join('\n'),
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, 'apps/back/Dockerfile');
  });

  it('Node.js version of the repository passes (SEC-06.13)', async () => {
    const nvmrc = await readFile(join(REPO, '.nvmrc'), 'utf8');

    const { errors } = await runChecks(REPO);

    assert.match(nvmrc.trim(), /^26\.\d+\.\d+$/);
    await readFile(join(REPO, 'apps/back/Dockerfile'), 'utf8');
    await readFile(join(REPO, 'apps/front/Dockerfile'), 'utf8');
    assert.deepEqual(
      errors.filter((f) => f.rule === 'SEC-06.13'),
      [],
    );
  });
});

// Tests of change 261208-1524. Names come from
// openspec/changes/261208-1524-dependency-updates/specs/security-checks/spec.md.

const NPM_ENTRY = [
  '  - package-ecosystem: "npm"',
  '    directory: "/"',
  '    schedule:',
  '      interval: "weekly"',
  '    cooldown:',
  '      default-days: 3',
].join('\n');

const ACTIONS_ENTRY = [
  '  - package-ecosystem: "github-actions"',
  '    directory: "/"',
  '    schedule:',
  '      interval: "weekly"',
].join('\n');

/** The errors of SEC-06.14 for a folder with CI and this Dependabot config (or none). */
async function updateErrors(dependabot) {
  const files = {
    '.github/workflows/ci.yml': GOOD_CI,
    'pnpm-workspace.yaml': GOOD_WORKSPACE,
  };
  if (dependabot !== undefined) files['.github/dependabot.yml'] = dependabot;
  const root = await folderWith(files);
  return (await runChecks(root)).errors.filter((f) => f.rule === 'SEC-06.14');
}

describe('Dependency update config', () => {
  it('Missing update config is an error (SEC-06.14)', async () => {
    const errors = await updateErrors(undefined);

    assert.equal(errors.length, 1);
    assert.equal(errors[0].file, '.github/dependabot.yml');
  });

  it('Missing npm updates are an error (SEC-06.14)', async () => {
    const errors = await updateErrors(
      `version: 2\nupdates:\n${ACTIONS_ENTRY}\n`,
    );

    assert.ok(errors.length > 0);
  });

  it('Missing action updates are an error (SEC-06.14)', async () => {
    const errors = await updateErrors(`version: 2\nupdates:\n${NPM_ENTRY}\n`);

    assert.ok(errors.length > 0);
  });

  it('Short cooldown is an error (SEC-06.14)', async () => {
    const npm = NPM_ENTRY.replace('default-days: 3', 'default-days: 0');

    const errors = await updateErrors(
      `version: 2\nupdates:\n${npm}\n${ACTIONS_ENTRY}\n`,
    );

    assert.ok(errors.length > 0);
  });

  it('Update config of the repository passes (SEC-06.14)', async () => {
    await readFile(join(REPO, '.github/dependabot.yml'), 'utf8');

    const { errors } = await runChecks(REPO);

    assert.deepEqual(
      errors.filter((f) => f.rule === 'SEC-06.14'),
      [],
    );
  });
});

// Tests of change 261208-1526. Names come from
// openspec/changes/261208-1526-docker-images/specs/security-checks/spec.md.

const GOOD_FROM = `FROM node:26.14.0-slim@sha256:${'a'.repeat(64)} AS base`;
const GOOD_IGNORE = '**/node_modules\n**/.env\n**/.env.*\n!**/.env.example\n';
const DOCKER_ENTRY = [
  '  - package-ecosystem: "docker"',
  '    directories: ["/apps/back", "/apps/front"]',
  '    schedule:',
  '      interval: "weekly"',
].join('\n');

/** The errors of `runChecks()` for a folder with CI, Dependabot and these files. */
async function imageErrors(files) {
  const root = await folderWith({
    '.github/workflows/ci.yml': GOOD_CI,
    'pnpm-workspace.yaml': GOOD_WORKSPACE,
    '.github/dependabot.yml': `version: 2\nupdates:\n${NPM_ENTRY}\n${ACTIONS_ENTRY}\n${DOCKER_ENTRY}\n`,
    '.dockerignore': GOOD_IGNORE,
    ...files,
  });
  return (await runChecks(root)).errors;
}

describe('Container image checks', () => {
  it('Root user in an image is an error (SEC-05.11)', async () => {
    const errors = await imageErrors({
      'apps/back/Dockerfile': `${GOOD_FROM}\nUSER node\nFROM base AS run\nCMD ["node"]\n`,
    });

    const found = errors.filter((f) => f.rule === 'SEC-05.11');
    assert.equal(found.length, 1);
    assert.equal(found[0].file, 'apps/back/Dockerfile');
  });

  it('Base image without a digest is an error (SEC-06.15)', async () => {
    const errors = await imageErrors({
      'apps/back/Dockerfile': 'FROM node:26.14.0-slim AS base\nUSER node\n',
    });

    const found = errors.filter((f) => f.rule === 'SEC-06.15');
    assert.equal(found.length, 1);
    assert.equal(found[0].file, 'apps/back/Dockerfile');
  });

  it('Env files in the build context are an error (SEC-07.9)', async () => {
    const root = await folderWith({
      'apps/back/Dockerfile': `${GOOD_FROM}\nUSER node\n`,
    });

    const found = (await runChecks(root)).errors.filter(
      (f) => f.rule === 'SEC-07.9',
    );

    assert.equal(found.length, 1);
    assert.equal(found[0].file, '.dockerignore');
  });

  it('Image without update config is an error (SEC-06.14)', async () => {
    const root = await folderWith({
      '.github/workflows/ci.yml': GOOD_CI,
      'pnpm-workspace.yaml': GOOD_WORKSPACE,
      '.github/dependabot.yml': `version: 2\nupdates:\n${NPM_ENTRY}\n${ACTIONS_ENTRY}\n`,
      '.dockerignore': GOOD_IGNORE,
      'apps/back/Dockerfile': `${GOOD_FROM}\nUSER node\n`,
    });

    const found = (await runChecks(root)).errors.filter(
      (f) => f.rule === 'SEC-06.14',
    );

    assert.equal(found.length, 1);
    assert.equal(found[0].file, '.github/dependabot.yml');
  });

  it('Container images of the repository pass (SEC-05.11)', async () => {
    const { errors } = await runChecks(REPO);

    const rules = ['SEC-05.11', 'SEC-06.14', 'SEC-06.15', 'SEC-07.9'];
    assert.deepEqual(
      errors.filter((f) => rules.includes(f.rule)),
      [],
    );
  });
});
