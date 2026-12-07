import type { INestApplication } from '@nestjs/common';
import { Logger, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { DiscoveryService, ModulesContainer, Reflector } from '@nestjs/core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { IS_PUBLIC } from '../src/common/auth/public.decorator.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261207-1137. Names come from
// openspec/changes/261207-1137-back-access-guard/specs/access-control/spec.md.

const USER_A: SessionUser = { id: 'user-a', roles: [] };
const ADMIN: SessionUser = { id: 'admin-1', roles: ['admin'] };

let app: INestApplication<App>;
let verify: ReturnType<typeof vi.fn<SessionVerifier['verify']>>;

/** Builds the app with a mock verifier that gives `user`. */
async function start(user: SessionUser | null): Promise<void> {
  verify = vi.fn<SessionVerifier['verify']>().mockResolvedValue(user);
  app = await createTestApp({
    controllers: [ProbeController],
    verifier: { verify },
  });
}

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  await app.close();
  vi.restoreAllMocks();
});

/** The method and the path of each controller handler without `@Public()` (AG7). */
function protectedRoutes(): { method: string; path: string }[] {
  const reflector = app.get(Reflector);
  const discovery = new DiscoveryService(app.get(ModulesContainer));
  const routes: { method: string; path: string }[] = [];
  for (const wrapper of discovery.getControllers()) {
    const type = wrapper.metatype as (new (...args: never[]) => object) | null;
    if (!type || !wrapper.instance) continue;
    const base = String(Reflect.getMetadata(PATH_METADATA, type) ?? '');
    const proto = Object.getPrototypeOf(wrapper.instance) as Record<
      string,
      unknown
    >;
    for (const name of Object.getOwnPropertyNames(proto)) {
      const handler = proto[name];
      if (name === 'constructor' || typeof handler !== 'function') continue;
      const path = Reflect.getMetadata(PATH_METADATA, handler) as
        string | undefined;
      if (path === undefined) continue;
      const isPublic = reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
        handler,
        type,
      ]);
      if (isPublic) continue;
      const method =
        RequestMethod[
          Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod
        ].toLowerCase();
      const full = `/${[base, path].filter(Boolean).join('/')}`
        .replace(/\/+/g, '/')
        .replace(/:[^/]+/g, '1');
      routes.push({ method, path: full });
    }
  }
  return routes;
}

describe('Deny by default', () => {
  it('Anonymous user cannot call a protected route (SEC-01.3)', async () => {
    await start(null);

    const res = await request(app.getHttpServer()).get('/probe/private');

    expectSafeError(res, 401);
    expect(res.body.metadata.errorCode).toBe('UNAUTHORIZED');
  });

  it('Public route needs no session (SEC-01.3)', async () => {
    await start(null);

    await request(app.getHttpServer()).get('/').expect(200);
  });

  it('Route list check (SEC-01.3)', async () => {
    await start(null);
    const routes = protectedRoutes();
    expect(routes.length).toBeGreaterThan(0);

    for (const route of routes) {
      const res = await request(app.getHttpServer())[route.method as 'get'](
        route.path,
      );
      expect(res.status, `${route.method} ${route.path}`).toBe(401);
    }
  });
});

describe('Session user', () => {
  it('Session user reaches the handler (SEC-01.5)', async () => {
    await start(USER_A);

    const res = await request(app.getHttpServer()).get('/probe/me').expect(200);

    expect(res.body.data).toEqual({ id: 'user-a' });
  });

  it('User ID in the body is rejected (SEC-01.5)', async () => {
    await start(USER_A);

    const res = await request(app.getHttpServer())
      .post('/probe')
      .send({ name: 'Ada', userId: 'user-b' });

    expectSafeError(res, 400);
  });
});

describe('Role check', () => {
  it('Regular user cannot call an admin route (SEC-01.4)', async () => {
    await start(USER_A);

    const res = await request(app.getHttpServer()).get('/probe/admin');

    expectSafeError(res, 403);
    expect(res.body.metadata.errorCode).toBe('FORBIDDEN');
  });

  it('Admin calls an admin route (SEC-01.4)', async () => {
    await start(ADMIN);

    await request(app.getHttpServer()).get('/probe/admin').expect(200);
  });
});

describe('Fail closed', () => {
  it('Broken session check denies access (SEC-10.2)', async () => {
    await start(null);
    verify.mockRejectedValue(new Error('session store down'));

    const res = await request(app.getHttpServer()).get('/probe/private');

    expectSafeError(res, 401);
    expect(res.text).not.toContain('session store down');
    const errorTexts = errorSpy.mock.calls.map((call) => String(call[0]));
    expect(errorTexts.some((text) => text.startsWith('500 '))).toBe(true);
  });
});
