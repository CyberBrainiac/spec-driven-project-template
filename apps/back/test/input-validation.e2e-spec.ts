import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261207-1136. Names come from
// openspec/changes/261207-1136-back-input-validation/specs/input-validation/spec.md.

let app: INestApplication<App>;

beforeEach(async () => {
  app = await createTestApp({ controllers: [ProbeController] });
});

afterEach(async () => {
  await app.close();
});

describe('Known fields only', () => {
  it('Unknown field is rejected (SEC-02.1)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .send({ name: 'Ada', isAdmin: true });

    expectSafeError(res, 400);
    expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
  });

  it('Prototype key in a body is rejected (SEC-03.12)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .set('Content-Type', 'application/json')
      .send('{ "name": "Ada", "__proto__": { "isAdmin": true } }');

    expectSafeError(res, 400);
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();
  });

  it('Valid body reaches the handler (SEC-02.1)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .send({ name: 'Ada' })
      .expect(201);

    expect(res.body.data).toEqual({ name: 'Ada' });
  });
});

describe('Type of each input value', () => {
  it('Object in a text filter is rejected (SEC-03.3)', async () => {
    const res = await request(app.getHttpServer()).get(
      '/probe?title[contains]=a',
    );

    expectSafeError(res, 400);
  });

  it('Array in a text filter is rejected (SEC-03.3)', async () => {
    const res = await request(app.getHttpServer()).get(
      '/probe?title=a&title=b',
    );

    expectSafeError(res, 400);
  });
});

describe('Page size', () => {
  it('Page size above the maximum is rejected (SEC-09.2)', async () => {
    const res = await request(app.getHttpServer()).get('/probe?take=10000');

    expectSafeError(res, 400);
    expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
  });

  it('Default page size (SEC-09.2)', async () => {
    const res = await request(app.getHttpServer()).get('/probe').expect(200);

    expect(res.body.data).toMatchObject({ take: 20, skip: 0 });
  });
});
