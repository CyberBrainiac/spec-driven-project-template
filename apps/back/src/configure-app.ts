import type { INestApplication } from '@nestjs/common';

/**
 * The app setup that only main.ts can do (SEC-00.6). main.ts and the e2e tests call it
 * (openspec change 261201-1412, AC10).
 */
export function configureApp(app: INestApplication): void {
  // CORS: only the origin of the front app. The browser can read `Retry-After`.
  app.enableCors({
    origin: [process.env.CORS_ORIGIN ?? 'http://localhost:3001'],
    exposedHeaders: ['Retry-After'],
  });
}
