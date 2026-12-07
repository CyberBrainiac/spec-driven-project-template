import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { parseEnv } from './common/config/env.js';
import {
  handleStartupError,
  registerProcessErrorHandlers,
} from './common/errors/process-error-handlers.js';

async function bootstrap() {
  // A wrong env variable stops the start (SEC-07.3) (openspec change 261207-1139, EV3).
  const env = parseEnv();
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = env.PORT;
  await app.listen(port);
  Logger.log(`Back is running on http://localhost:${port}`, 'Bootstrap');
}

// The errors outside a request (openspec change 261126-1156, EO1).
registerProcessErrorHandlers();
await bootstrap().catch((error: unknown) => handleStartupError(error));
