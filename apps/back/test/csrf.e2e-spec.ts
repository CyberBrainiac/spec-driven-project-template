import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261207-1138. Names come from
// openspec/changes/261207-1138-back-csrf-guard/specs/access-control/spec.md.

let app: INestApplication<App>;

beforeEach(async () => {
  app = await createTestApp({ controllers: [ProbeController] });
});

afterEach(async () => {
  await app.close();
});

describe('JSON body only', () => {
  it('Form body is rejected (SEC-01.11)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('name=Ada');

    expectSafeError(res, 415);
    expect(res.body.metadata.errorCode).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('Text body is rejected (SEC-01.11)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .set('Content-Type', 'text/plain')
      .send('{"name":"Ada"}');

    expectSafeError(res, 415);
  });

  it('JSON body with a charset is accepted (SEC-01.11)', async () => {
    await request(app.getHttpServer())
      .post('/probe')
      .set('Content-Type', 'application/json; charset=utf-8')
      .send('{"name":"Ada"}')
      .expect(201);
  });
});

describe('Cross-site guard', () => {
  it('Cross-site request cannot change data (SEC-01.12)', async () => {
    const res = await crossSite(
      request(app.getHttpServer()).post('/probe'),
    ).send({ name: 'Ada' });

    expectSafeError(res, 403);
    expect(res.body.metadata.errorCode).toBe('FORBIDDEN');
  });

  it('Cross-site fetch cannot read data (SEC-01.12)', async () => {
    const res = await crossSite(request(app.getHttpServer()).get('/probe'));

    expectSafeError(res, 403);
  });

  it('Cross-site link opens a page (SEC-01.12)', async () => {
    await request(app.getHttpServer())
      .get('/probe')
      .set('Sec-Fetch-Site', 'cross-site')
      .set('Sec-Fetch-Mode', 'navigate')
      .expect(200);
  });

  it('Same-site request passes (SEC-01.12)', async () => {
    await request(app.getHttpServer())
      .post('/probe')
      .set('Sec-Fetch-Site', 'same-site')
      .send({ name: 'Ada' })
      .expect(201);
  });

  it('Request without fetch metadata passes (SEC-01.12)', async () => {
    await request(app.getHttpServer())
      .post('/probe')
      .send({ name: 'Ada' })
      .expect(201);
  });
});
