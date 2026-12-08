import { Test } from '@nestjs/testing';
import type { INestApplication, Type } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import {
  SESSION_VERIFIER,
  type SessionVerifier,
} from '../../src/common/auth/session-verifier.js';

export interface TestAppOptions {
  /** Test-only controllers, for example ProbeController (openspec change 261207-1136, IV4). */
  controllers?: Type[];
  /** Replaces SESSION_VERIFIER, for example with a mock (openspec change 261207-1137, AG2). */
  verifier?: SessionVerifier;
  /** Test-only modules, for example a provider with a shutdown hook (openspec change 261208-1518, GS5). */
  imports?: Type[];
}

/**
 * Builds AppModule and calls configureApp(), as main.ts does (SEC-00.6).
 * Set the env variables first (openspec change 261207-1135, HH6).
 */
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({
    imports: [AppModule, ...(options.imports ?? [])],
    controllers: options.controllers ?? [],
  });
  if (options.verifier) {
    builder.overrideProvider(SESSION_VERIFIER).useValue(options.verifier);
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}
