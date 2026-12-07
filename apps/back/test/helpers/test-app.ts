import { Test } from '@nestjs/testing';
import type { INestApplication, Type } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';

export interface TestAppOptions {
  /** Test-only controllers, for example ProbeController (openspec change 261207-1136, IV4). */
  controllers?: Type[];
}

/**
 * Builds AppModule and calls configureApp(), as main.ts does (SEC-00.6).
 * Set the env variables first (openspec change 261207-1135, HH6).
 */
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}
