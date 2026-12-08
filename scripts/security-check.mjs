#!/usr/bin/env node
// The static and config security checks of docs/security.md §11 (openspec change 261207-1144, SS1–SS6).
// Usage: node scripts/security-check.mjs   (run it from the repository root)

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const CODE = /\.(ts|tsx|js|mjs|cjs)$/;
const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  '.next',
  'coverage',
  '.turbo',
  '.git',
  'test-results',
  'playwright-report',
]);
const SKIP_FILES = /(\.spec\.tsx?|\.e2e-spec\.ts|\.journey\.ts)$/;

/** True when `file` is in the folder `dir` or is `dir`. */
const inside = (file, dir) => file === dir || file.startsWith(`${dir}/`);

const scopes = {
  backSrc: (f) => CODE.test(f) && inside(f, 'apps/back/src'),
  frontSrc: (f) => CODE.test(f) && inside(f, 'apps/front/src'),
  front: (f) => CODE.test(f) && inside(f, 'apps/front'),
  apps: (f) => CODE.test(f) && inside(f, 'apps'),
  file: (path) => (f) => f === path,
  codeAndConfig: (f) => CODE.test(f) || /\.(json|ya?ml)$/.test(f),
  codeJsonEnv: (f) =>
    CODE.test(f) || f.endsWith('.json') || /(^|\/)\.env\.example$/.test(f),
};

/** The code checks of design.md §2.1: rule, scope, pattern, result. */
const CODE_CHECKS = [
  [
    'SEC-00.5',
    scopes.file('apps/back/src/main.ts'),
    /useGlobal(Guards|Pipes|Filters|Interceptors)\(/g,
    'error',
  ],
  ['SEC-01.3', scopes.backSrc, /@Public\(\)/g, 'review'],
  [
    'SEC-01.14',
    scopes.file('apps/front/next.config.ts'),
    /allowedOrigins/g,
    'review',
  ],
  [
    'SEC-02.2',
    scopes.backSrc,
    /@(Body|Query|Param)\([^)]*\)\s*\w+\s*:\s*(any|Record<string,\s*unknown>)\b/g,
    'error',
  ],
  [
    'SEC-02.3',
    scopes.backSrc,
    /\b(data|where)\s*:\s*(req\.|request\.)?(body|query)\b/g,
    'error',
  ],
  [
    'SEC-03.2',
    scopes.backSrc,
    /\$queryRawUnsafe|\$executeRawUnsafe|Prisma\.raw\(/g,
    'review',
  ],
  [
    'SEC-03.5',
    (f) =>
      scopes.frontSrc(f) && f !== 'apps/front/src/components/safe-html.tsx',
    /dangerouslySetInnerHTML/g,
    'error',
  ],
  [
    'SEC-03.8',
    scopes.apps,
    /child_process|(?<!\.)\bexec\(|(?<!\.)\bexecSync\(/g,
    'review',
  ],
  ['SEC-03.9', scopes.apps, /\beval\(|new Function\(/g, 'error'],
  ['SEC-03.12', scopes.apps, /__proto__(?!\s*:\s*null)/g, 'review'],
  [
    'SEC-03.14',
    scopes.apps,
    /for\s*\(\s*(const|let|var)\s+\w+\s+in\s/g,
    'review',
  ],
  [
    'SEC-04.6',
    scopes.frontSrc,
    /localStorage\.(setItem|getItem)\([^)]*(token|jwt|session)/gi,
    'error',
  ],
  ['SEC-05.2', scopes.backSrc, /origin\s*:\s*(true|'\*'|"\*")/g, 'error'],
  [
    'SEC-05.7',
    scopes.codeAndConfig,
    /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED/g,
    'error',
  ],
  ['SEC-05.8', scopes.front, /unsafe-inline|unsafe-eval/g, 'review'],
  [
    'SEC-06.10',
    scopes.frontSrc,
    /<script\b(?![^>]*\bintegrity=)[^>]*\bsrc=["']https?:\/\//g,
    'error',
  ],
  [
    'SEC-07.2',
    scopes.codeJsonEnv,
    /NEXT_PUBLIC_\w*(SECRET|PRIVATE|PASSWORD|TOKEN|KEY)/g,
    'error',
  ],
  ['SEC-07.4', scopes.backSrc, /Math\.random\(/g, 'review'],
  [
    'SEC-08.7',
    scopes.file('apps/front/next.config.ts'),
    /hostname\s*:\s*['"]\*\*['"]/g,
    'error',
  ],
  ['SEC-09.6', scopes.apps, /new RegExp\((?!\s*['"`])/g, 'review'],
  ['SEC-10.3', scopes.apps, /catch\s*(\([^)]*\))?\s*\{\s*\}/g, 'error'],
  ['SEC-10.7', scopes.backSrc, /console\.(log|debug)\(/g, 'error'],
];

const IGNORE =
  /^\/\/\s*security-check-ignore\s+(SEC-\d+\.\d+)\s*(?::\s*(.*))?$/;

/** All files under `root` that the checks read (SS5), as paths with `/`. */
async function listFiles(root, dir = root) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...(await listFiles(root, join(dir, entry.name))));
    } else if (entry.isFile()) {
      const file = relative(root, join(dir, entry.name)).split(sep).join('/');
      if (SKIP_FILES.test(file)) continue;
      if (inside(file, 'apps/back/test')) continue;
      if (/^scripts\/security-check.*\.mjs$/.test(file)) continue;
      files.push(file);
    }
  }
  return files;
}

/** Reads a file, or gives `undefined` when it does not exist. */
async function readText(root, file) {
  try {
    return await readFile(join(root, file), 'utf8');
  } catch {
    return undefined;
  }
}

/** The findings of the code checks and of the ignore comments in one file (SS2, SS4). */
function checkCode(file, text, out) {
  const lines = text.split(/\r?\n/);
  const lineOf = (index) => text.slice(0, index).split('\n').length;

  // An ignore comment needs a reason of 10 or more characters (SEC-00.4).
  lines.forEach((line, i) => {
    const match = IGNORE.exec(line.trim());
    if (match && (match[2] ?? '').trim().length < 10) {
      out.errors.push({
        rule: 'SEC-00.4',
        file,
        line: i + 1,
        text: line.trim(),
      });
    }
  });

  for (const [rule, inScope, pattern, result] of CODE_CHECKS) {
    if (!inScope(file)) continue;
    for (const match of text.matchAll(pattern)) {
      const line = lineOf(match.index);
      const ignore = IGNORE.exec((lines[line - 2] ?? '').trim());
      if (ignore && ignore[1] === rule && (ignore[2] ?? '').trim().length >= 10)
        continue;
      const finding = { rule, file, line, text: lines[line - 1].trim() };
      (result === 'error' ? out.errors : out.reviews).push(finding);
    }
  }
}

/** The config checks of design.md §2.2 (SS3). A missing file gives no finding. */
async function checkConfig(root, files, out) {
  const error = (rule, file, line, text) =>
    out.errors.push({ rule, file, line, text });

  // SEC-03.15: the back app runs with --disable-proto=delete.
  const backPackage = await readText(root, 'apps/back/package.json');
  if (backPackage !== undefined) {
    const scripts = JSON.parse(backPackage).scripts ?? {};
    for (const name of [
      'dev',
      'start',
      'start:dev',
      'start:debug',
      'start:prod',
    ]) {
      if (
        scripts[name] !== undefined &&
        !scripts[name].includes('--disable-proto=delete')
      ) {
        error(
          'SEC-03.15',
          'apps/back/package.json',
          1,
          `script "${name}" has no --disable-proto=delete`,
        );
      }
    }
  }
  for (const file of files.filter((f) =>
    /^apps\/back\/vitest\.config[^/]*\.ts$/.test(f),
  )) {
    if (!(await readText(root, file)).includes('--disable-proto=delete')) {
      error(
        'SEC-03.15',
        file,
        1,
        'the Vitest config has no --disable-proto=delete',
      );
    }
  }

  // SEC-06.3: a new package version waits one day.
  const workspace = await readText(root, 'pnpm-workspace.yaml');
  if (workspace !== undefined) {
    const age = /^minimumReleaseAge:\s*(\d+)/m.exec(workspace);
    if (!age || Number(age[1]) < 1440) {
      error(
        'SEC-06.3',
        'pnpm-workspace.yaml',
        1,
        'minimumReleaseAge is missing or below 1440',
      );
    }
  }

  // SEC-06.5: no open dependency version.
  for (const file of files.filter(
    (f) => f === 'package.json' || f.endsWith('/package.json'),
  )) {
    const json = JSON.parse(await readText(root, file));
    for (const group of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ]) {
      for (const [name, version] of Object.entries(json[group] ?? {})) {
        if (['*', 'latest', 'x'].includes(String(version).trim())) {
          error('SEC-06.5', file, 1, `${group}.${name} is "${version}"`);
        }
      }
    }
  }

  // SEC-06.13: .nvmrc, engines.node and @types/node agree (openspec change 261208-1414, NV5).
  const nvmrc = await readText(root, '.nvmrc');
  if (nvmrc !== undefined) {
    const version = /^(\d+)\.\d+\.\d+$/.exec(nvmrc.trim());
    if (!version) {
      error(
        'SEC-06.13',
        '.nvmrc',
        1,
        `.nvmrc is "${nvmrc.trim()}", expected one exact version`,
      );
    } else {
      const major = Number(version[1]);
      const range = `>=${major} <${major + 1}`;
      for (const file of files.filter(
        (f) => f === 'package.json' || f.endsWith('/package.json'),
      )) {
        const json = JSON.parse(await readText(root, file));
        const engines = json.engines?.node;
        if (
          engines !== undefined &&
          String(engines).trim().replace(/\s+/g, ' ') !== range
        ) {
          error(
            'SEC-06.13',
            file,
            1,
            `engines.node is "${engines}", expected "${range}"`,
          );
        }
        for (const group of ['dependencies', 'devDependencies']) {
          const types = json[group]?.['@types/node'];
          if (
            types !== undefined &&
            /\d+/.exec(String(types))?.[0] !== String(major)
          ) {
            error(
              'SEC-06.13',
              file,
              1,
              `${group}.@types/node is "${types}", expected "^${major}"`,
            );
          }
        }
      }
      // The Dockerfile rows (openspec change 261208-1526, DI5, DI6).
      const exact = nvmrc.trim();
      const pnpm = /pnpm@([\d.]+)/.exec(
        (await readText(root, 'package.json')) ?? '',
      )?.[1];
      for (const file of files.filter(isDockerfile)) {
        const lines = (await readText(root, file)).split(/\r?\n/);
        lines.forEach((line, i) => {
          const tag = /^\s*FROM\s+(?:--\S+\s+)*node:([^\s@]+)/i.exec(line)?.[1];
          if (tag !== undefined && !new RegExp(`^${exact}(\\D|$)`).test(tag)) {
            error(
              'SEC-06.13',
              file,
              i + 1,
              `the image tag is "node:${tag}", expected "node:${exact}..."`,
            );
          }
          for (const match of line.matchAll(/pnpm@([\d.]+)/g)) {
            if (pnpm !== undefined && match[1] !== pnpm) {
              error(
                'SEC-06.13',
                file,
                i + 1,
                `pnpm@${match[1]}, expected pnpm@${pnpm} of packageManager`,
              );
            }
          }
        });
      }
    }
  }

  // The container image checks (openspec change 261208-1526, DI4, DI5, DI7).
  await checkImages(root, files, error);

  // The CI config checks (openspec change 261207-1145, CI6). They run only when workflows exist.
  const workflows = files.filter((f) =>
    /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f),
  );
  if (workflows.length > 0) {
    let audit = false;
    let secretScan = false;
    for (const file of workflows) {
      const lines = (await readText(root, file)).split(/\r?\n/);
      lines.forEach((line, i) => {
        // SEC-06.2: CI installs only the locked versions.
        if (
          /\bpnpm\s+(install|i)\b/.test(line) &&
          !line.includes('--frozen-lockfile')
        ) {
          error('SEC-06.2', file, i + 1, line.trim());
        }
        if (
          /\bpnpm\s+audit\b.*--audit-level[\s=](high|moderate|low)\b/.test(line)
        )
          audit = true;
        if (/\bgitleaks\b/.test(line) && !/^\s*#/.test(line)) secretScan = true;
      });
    }
    if (!audit)
      error(
        'SEC-06.6',
        '.github/workflows',
        1,
        'no workflow runs pnpm audit --audit-level high',
      );
    if (!secretScan)
      error('SEC-07.1', '.github/workflows', 1, 'no workflow runs gitleaks');
    // SEC-06.14: Dependabot proposes the updates (openspec change 261208-1524, DU7).
    await checkDependabot(root, workspace, error, files.filter(isDockerfile));
    // SEC-06.4: an unreviewed install script stops pnpm install.
    if (!/^strictDepBuilds:\s*true\s*$/m.test(workspace ?? '')) {
      error(
        'SEC-06.4',
        'pnpm-workspace.yaml',
        1,
        'strictDepBuilds: true is missing',
      );
    }
  }

  // SEC-06.8: actions pinned to a commit SHA, and top-level permissions.
  for (const file of files.filter((f) =>
    /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f),
  )) {
    const lines = (await readText(root, file)).split(/\r?\n/);
    if (!lines.some((line) => /^permissions:/.test(line))) {
      error('SEC-06.8', file, 1, 'the workflow has no top-level permissions');
    }
    lines.forEach((line, i) => {
      const uses = /^\s*-?\s*uses:\s*['"]?([^\s'"#]+)/.exec(line)?.[1];
      if (uses && !uses.startsWith('./') && !/@[0-9a-f]{40}$/.test(uses)) {
        error('SEC-06.8', file, i + 1, line.trim());
      }
    });
  }
}

/**
 * The entries of a Dependabot config: the ecosystem and the text of each entry.
 * Patterns, no YAML package (openspec change 261208-1524, DU7).
 */
export function dependabotEntries(text) {
  return text
    .split(/^\s*-\s*package-ecosystem:/m)
    .slice(1)
    .map((part) => ({
      ecosystem: /^\s*['"]?([\w-]+)/.exec(part)?.[1] ?? '',
      text: part,
    }));
}

/** True for a Dockerfile of an app, for example `apps/back/Dockerfile`. */
const isDockerfile = (file) => /^apps\/[^/]+\/Dockerfile$/.test(file);

/** SEC-05.11, SEC-06.15 and SEC-07.9 for each Dockerfile of an app. */
async function checkImages(root, files, error) {
  const dockerfiles = files.filter(isDockerfile);
  for (const file of dockerfiles) {
    const lines = (await readText(root, file)).split(/\r?\n/);
    const stages = new Set();
    let user;
    lines.forEach((line, i) => {
      const from = /^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(
        line,
      );
      if (from) {
        // SEC-06.15: an image needs a digest; an earlier stage name does not.
        if (
          !stages.has(from[1].toLowerCase()) &&
          !from[1].includes('@sha256:')
        ) {
          error('SEC-06.15', file, i + 1, line.trim());
        }
        if (from[2]) stages.add(from[2].toLowerCase());
        user = undefined;
      }
      const set = /^\s*USER\s+(\S+)/i.exec(line)?.[1];
      if (set !== undefined) user = set.split(':')[0];
    });
    // SEC-05.11: the last stage runs as a user that is not root.
    if (user === undefined || user === 'root' || user === '0') {
      error(
        'SEC-05.11',
        file,
        1,
        'the last stage has no USER line, or it is root',
      );
    }
  }
  // SEC-07.9: .dockerignore keeps the env files out of the build context.
  if (dockerfiles.length > 0) {
    const ignore = (await readText(root, '.dockerignore')) ?? '';
    const lines = ignore.split(/\r?\n/).map((line) => line.trim());
    if (!lines.includes('**/.env') || !lines.includes('**/.env.*')) {
      error(
        'SEC-07.9',
        '.dockerignore',
        1,
        '.dockerignore is missing, or it has no **/.env and **/.env.* lines',
      );
    }
  }
}

/**
 * SEC-06.14: npm and github-actions updates, with a cooldown of minimumReleaseAge or more,
 * and a docker entry for the folder of each Dockerfile (openspec change 261208-1526, DI12).
 */
async function checkDependabot(root, workspace, error, dockerfiles = []) {
  const file = '.github/dependabot.yml';
  const text = await readText(root, file);
  if (text === undefined) {
    error('SEC-06.14', file, 1, 'the Dependabot config is missing');
    return;
  }
  const entries = dependabotEntries(text);
  for (const ecosystem of ['npm', 'github-actions']) {
    if (!entries.some((e) => e.ecosystem === ecosystem)) {
      error('SEC-06.14', file, 1, `no "${ecosystem}" entry`);
    }
  }
  const docker = entries
    .filter((e) => e.ecosystem === 'docker')
    .map((e) => e.text)
    .join('\n');
  for (const dockerfile of dockerfiles) {
    const folder = `/${dockerfile.slice(0, -'/Dockerfile'.length)}`;
    if (!new RegExp(`['"]${folder}['"]`).test(docker)) {
      error('SEC-06.14', file, 1, `no "docker" entry for ${folder}`);
    }
  }
  const age = Number(
    /^minimumReleaseAge:\s*(\d+)/m.exec(workspace ?? '')?.[1] ?? 0,
  );
  const days = Math.max(1, Math.ceil(age / 1440));
  for (const entry of entries.filter((e) => e.ecosystem === 'npm')) {
    const cooldown = /default-days:\s*(\d+)/.exec(entry.text)?.[1];
    if (cooldown === undefined || Number(cooldown) < days) {
      error(
        'SEC-06.14',
        file,
        1,
        `the npm entry has default-days ${cooldown ?? 'missing'}, expected ${days} or more`,
      );
    }
  }
}

/** Runs all checks on the folder `root`. Gives `{ errors, reviews }` (SS1). */
export async function runChecks(root) {
  const out = { errors: [], reviews: [] };
  const files = await listFiles(root);
  for (const file of files) {
    if (
      !CODE.test(file) &&
      !scopes.codeAndConfig(file) &&
      !scopes.codeJsonEnv(file)
    )
      continue;
    checkCode(file, await readText(root, file), out);
  }
  await checkConfig(root, files, out);
  return out;
}

// The CLI (SS6).
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { errors, reviews } = await runChecks(process.cwd());
  for (const f of reviews)
    console.log(`REVIEW ${f.rule} ${f.file}:${f.line} ${f.text}`);
  for (const f of errors)
    console.log(`ERROR ${f.rule} ${f.file}:${f.line} ${f.text}`);
  console.log(`${errors.length} error(s), ${reviews.length} review hit(s)`);
  process.exitCode = errors.length > 0 ? 1 : 0;
}
