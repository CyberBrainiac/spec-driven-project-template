import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261207-1135 (and 261208-1520 at the end). Names come from
// openspec/changes/261207-1135-back-http-hardening/specs/http-security/spec.md.

let app: INestApplication<App>;

beforeEach(async () => {
  // A new app for each test, so the rate limit starts empty.
  app = await createTestApp();
});

afterEach(async () => {
  await app.close();
});

describe('Security headers of the back app', () => {
  it('Security headers are set (SEC-05.1)', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers).not.toHaveProperty('x-powered-by');
  });

  it('Back app cannot be framed (SEC-05.9)', async () => {
    const res = await request(app.getHttpServer()).get('/');

    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toContain(
      "frame-ancestors 'none'",
    );
    expect(res.headers['content-security-policy']).toContain(
      "default-src 'none'",
    );
  });

  it('Browser keeps HTTPS (SEC-07.8)', async () => {
    const res = await request(app.getHttpServer()).get('/');

    expect(res.headers['strict-transport-security']).toContain(
      'max-age=31536000',
    );
  });

  it('Error response has the security headers (SEC-05.1)', async () => {
    const res = await request(app.getHttpServer())
      .get('/unknown-route')
      .expect(404);

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });
});

describe('Body size limit', () => {
  it('Large body is rejected (SEC-09.3)', async () => {
    const body = { text: 'a'.repeat(200 * 1024) };

    const res = await request(app.getHttpServer()).post('/').send(body);

    expectSafeError(res, 413);
    expect(res.body.metadata.errorCode).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('Rate limit', () => {
  it('Too many requests are limited (SEC-09.1)', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 100; i++) {
      await request(server).get('/').expect(200);
    }

    const res = await request(server).get('/');

    expectSafeError(res, 429);
    expect(res.body.metadata.errorCode).toBe('TOO_MANY_REQUESTS');
    const retryAfter = Number(res.headers['retry-after']);
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(60);
  });
});

// E2E test of change 261208-1520. Names come from
// openspec/changes/261208-1520-trust-proxy/specs/http-security/spec.md.
describe('Client IP address behind a proxy', () => {
  /** Builds a new app with this TRUST_PROXY, so the rate limit starts empty. */
  async function appWithProxies(value: string | undefined): Promise<App> {
    await app.close();
    vi.stubEnv('TRUST_PROXY', value);
    app = await createTestApp();
    return app.getHttpServer();
  }

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('Clients behind one proxy have separate limits (SEC-09.8)', async () => {
    const server = await appWithProxies('1');
    for (let i = 0; i < 100; i++) {
      await request(server).get('/').set('X-Forwarded-For', '203.0.113.1');
    }

    await request(server)
      .get('/')
      .set('X-Forwarded-For', '203.0.113.2')
      .expect(200);
  });

  it('Forwarded address without a proxy is ignored (SEC-09.8)', async () => {
    const server = await appWithProxies(undefined);
    for (let i = 0; i < 100; i++) {
      await request(server).get('/').set('X-Forwarded-For', `203.0.113.${i}`);
    }

    await request(server)
      .get('/')
      .set('X-Forwarded-For', '203.0.113.250')
      .expect(429);
  });

  it('Fake first address behind a proxy is ignored (SEC-09.8)', async () => {
    const server = await appWithProxies('1');
    for (let i = 0; i < 100; i++) {
      await request(server)
        .get('/')
        .set('X-Forwarded-For', `198.51.100.${i}, 203.0.113.1`);
    }

    await request(server)
      .get('/')
      .set('X-Forwarded-For', '198.51.100.9, 203.0.113.1')
      .expect(429);
  });
});
