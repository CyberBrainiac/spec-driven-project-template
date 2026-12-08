import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261208-1519. Names come from
// openspec/changes/261208-1519-health-route/specs/health/spec.md.

let app: INestApplication<App>;

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

describe('Health route', () => {
  it('Health route answers (SEC-01.3)', async () => {
    vi.stubEnv('APP_VERSION', '4f2c9e1');
    app = await createTestApp();

    const res = await request(app.getHttpServer()).get('/health').expect(200);

    expect(res.body).toEqual({
      success: true,
      data: { status: 'ok', version: '4f2c9e1' },
      statusCode: 200,
    });
  });

  it('Health route without a version', async () => {
    vi.stubEnv('APP_VERSION', undefined);
    app = await createTestApp();

    const res = await request(app.getHttpServer()).get('/health').expect(200);

    expect(res.body.data).toEqual({ status: 'ok', version: 'unknown' });
  });

  it('Health route has no rate limit (SEC-09.1)', async () => {
    app = await createTestApp();
    const server = app.getHttpServer();
    for (let i = 0; i < 150; i++) {
      await request(server).get('/health');
    }

    await request(server).get('/health').expect(200);
  });
});
