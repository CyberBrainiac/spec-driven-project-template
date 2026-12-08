import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthGuard } from './common/auth/auth.guard.js';
import { RolesGuard } from './common/auth/roles.guard.js';
import {
  NoSessionVerifier,
  SESSION_VERIFIER,
} from './common/auth/session-verifier.js';
import { backErrorHandlers } from './common/errors/error-handlers.js';
import { logError } from './common/errors/error-logger.js';
import { ERROR_HANDLERS, ERROR_LOGGER } from './common/errors/error.tokens.js';
import { CrossSiteGuard } from './common/csrf/cross-site.guard.js';
import { JsonBodyGuard } from './common/csrf/json-body.guard.js';
import { AppValidationPipe } from './common/pipes/app-validation.pipe.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { ShutdownLog } from './common/lifecycle/shutdown-log.js';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
    // 100 requests in 60 seconds for each IP address (openspec change 261207-1135, HH4).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    // GET /health (openspec change 261208-1519, HR1).
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    // The rate limit runs first (SEC-09.1) (openspec change 261207-1135, HH4).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // The CSRF guards (SEC-01.11, SEC-01.12) (openspec change 261207-1138, CS4).
    { provide: APP_GUARD, useClass: CrossSiteGuard },
    { provide: APP_GUARD, useClass: JsonBodyGuard },
    // Deny by default (SEC-01.3) and the role check (SEC-01.4) (openspec change 261207-1137, AG3, AG4).
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: SESSION_VERIFIER, useClass: NoSessionVerifier },
    AppService,
    // The global exception filter (openspec change 261126-1154, EF2).
    { provide: ERROR_HANDLERS, useValue: backErrorHandlers },
    { provide: ERROR_LOGGER, useValue: logError },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Each body, query and route parameter is checked against its DTO (SEC-02.1, SEC-03.3)
    // (openspec change 261207-1136, IV1, IV7).
    { provide: APP_PIPE, useClass: AppValidationPipe },
    // The global response interceptor (openspec change 261126-1155, RI1).
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    // The log lines of a stop (openspec change 261208-1518, GS2).
    ShutdownLog,
  ],
})
export class AppModule {}
