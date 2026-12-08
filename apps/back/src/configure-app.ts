import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { parseEnv } from './common/config/env.js';

/**
 * The app setup that only main.ts can do (SEC-00.6). main.ts and the e2e tests call it
 * (openspec change 261201-1412, AC10).
 */
export function configureApp(app: INestApplication): void {
  // Graceful shutdown on SIGTERM (deploy) and SIGINT (Ctrl+C) only (openspec change 261208-1518, GS1).
  app.enableShutdownHooks(['SIGTERM', 'SIGINT']);
  // Security headers (SEC-05.1, SEC-05.9, SEC-07.8) (openspec change 261207-1135, HH1).
  app.use(
    helmet({
      frameguard: { action: 'deny' },
      contentSecurityPolicy: {
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  // CORS: only the origin of the front app. The browser can read `Retry-After`.
  app.enableCors({
    origin: [parseEnv().CORS_ORIGIN],
    exposedHeaders: ['Retry-After'],
  });
}
