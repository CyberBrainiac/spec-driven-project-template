import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261208-1521. Names come from
// openspec/changes/261208-1521-request-id/specs/request-id/spec.md.

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let app: INestApplication<App>;

beforeEach(async () => {
  app = await createTestApp({ controllers: [ProbeController] });
});

afterEach(async () => {
  await app.close();
});

describe('Request ID of each response', () => {
  it('New request ID', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);

    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('Two requests get two IDs', async () => {
    const server = app.getHttpServer();
    const first = await request(server).get('/');
    const second = await request(server).get('/');

    expect(first.headers['x-request-id']).not.toBe(
      second.headers['x-request-id'],
    );
  });

  it('Error response has the request ID', async () => {
    const res = await request(app.getHttpServer())
      .get('/probe/private')
      .set('X-Request-Id', 'edge-7f3a9c21')
      .expect(401);

    expect(res.headers['x-request-id']).toBe('edge-7f3a9c21');
    expect(res.body.metadata.requestId).toBe('edge-7f3a9c21');
  });

  it('Body limit response has the request ID (SEC-09.3)', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe')
      .send({ name: 'a'.repeat(200 * 1024) })
      .expect(413);

    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(res.body.metadata.requestId).toBe(res.headers['x-request-id']);
  });
});
