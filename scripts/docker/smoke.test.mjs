import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { after, describe, it } from 'node:test';
import { promisify } from 'node:util';

// Smoke tests of the container images (openspec change 261208-1526, DI12). Names come from
// openspec/changes/261208-1526-docker-images/specs/container-images/spec.md.
// Build the images first (README "Docker"). The CI job `docker` runs `pnpm test:docker`.

const run = promisify(execFile);
const docker = (...args) => run('docker', args, { timeout: 60_000 });

const hasDocker = await docker('version')
  .then(() => true)
  .catch(() => false);
const skip = hasDocker ? false : 'docker is not installed';

const containers = [];
after(async () => {
  for (const id of containers) await docker('rm', '-f', id).catch(() => {});
});

/** Starts the image with these env variables and gives the container ID and its base URL. */
async function start(image, port, env = {}) {
  const envArgs = Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]);
  const { stdout } = await docker(
    'run',
    '-d',
    '-p',
    `127.0.0.1::${port}`,
    ...envArgs,
    image,
  );
  const id = stdout.trim();
  containers.push(id);
  const mapped = (await docker('port', id, String(port))).stdout.trim();
  const hostPort = mapped.split('\n')[0].split(':').pop();
  return { id, url: `http://127.0.0.1:${hostPort}` };
}

/** Sends GET until the app answers, at most 30 seconds. */
async function getWhenReady(url) {
  const end = Date.now() + 30_000;
  for (;;) {
    try {
      return await fetch(url);
    } catch (error) {
      if (Date.now() > end) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

describe('Back image', { skip }, () => {
  it('Back image answers the health route', async () => {
    const { url } = await start('template-back', 3000);

    const res = await getWhenReady(`${url}/health`);

    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.status, 'ok');
  });

  it('Back image runs as a user that is not root (SEC-05.11)', async () => {
    const { stdout } = await docker('run', '--rm', 'template-back', 'id', '-u');

    assert.notEqual(stdout.trim(), '0');
  });

  it('Back image has no env file (SEC-07.9)', async () => {
    const { stdout } = await docker(
      'run',
      '--rm',
      'template-back',
      'sh',
      '-c',
      'grep -rl SECRET_MARKER /app || true',
    );

    assert.equal(stdout.trim(), '');
  });
});

describe('Front image', { skip }, () => {
  it('Front image serves the start page (SEC-05.8)', async () => {
    const { url } = await start('template-front', 3001);

    const res = await getWhenReady(`${url}/`);

    assert.equal(res.status, 200);
    assert.ok(res.headers.get('content-security-policy'));
  });

  it('Front image runs as a user that is not root (SEC-05.11)', async () => {
    const { stdout } = await docker(
      'run',
      '--rm',
      'template-front',
      'id',
      '-u',
    );

    assert.notEqual(stdout.trim(), '0');
  });
});

describe('Stop of a container', { skip }, () => {
  it('Back container stops cleanly', async () => {
    const { id, url } = await start('template-back', 3000);
    await getWhenReady(`${url}/health`);

    const begin = Date.now();
    await docker('stop', '--time', '10', id);
    const seconds = (Date.now() - begin) / 1000;

    const code = (
      await docker('inspect', '--format', '{{.State.ExitCode}}', id)
    ).stdout.trim();
    const { stdout, stderr } = await docker('logs', id);
    const log = stdout + stderr;
    assert.ok(seconds < 10, `the stop took ${seconds} s`);
    // Node.js as process 1 ignores the SIGTERM that Nest sends again after the
    // close, so it ends with 0. With `docker run --init` it ends with 143 (DI8).
    assert.ok(['0', '143'].includes(code), `the exit code is ${code}`);
    assert.match(log, /Back is stopping \(SIGTERM\)/);
    assert.match(log, /Back stopped/);
  });
});
