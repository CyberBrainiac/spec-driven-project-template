import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';

// E2E test of change 261201-1412. Names come from
// openspec/changes/261201-1412-api-client/specs/cors/spec.md.

describe('Requests from the front app', () => {
  let app: INestApplication<App>;

  /** Starts the app as main.ts does. Call it after the env variables are set. */
  async function startApp(): Promise<void> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  }

  beforeEach(() => {
    vi.stubEnv('CORS_ORIGIN', undefined);
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('Preflight from the front app', async () => {
    await startApp();

    const result = await request(app.getHttpServer())
      .options('/')
      .set('Origin', 'http://localhost:3001')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(result.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );
    expect(result.headers['access-control-allow-methods']).toContain('POST');
  });

  it('Request from the front app', async () => {
    await startApp();

    const result = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://localhost:3001')
      .expect(200);

    expect(result.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );
    expect(result.headers['access-control-expose-headers']).toBe('Retry-After');
  });

  it('Request from another origin', async () => {
    await startApp();

    const result = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'https://other.example');

    expect(result.headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('Origin from the environment', async () => {
    vi.stubEnv('CORS_ORIGIN', 'https://app.example');
    await startApp();

    const result = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'https://app.example');

    expect(result.headers['access-control-allow-origin']).toBe(
      'https://app.example',
    );
  });
});
