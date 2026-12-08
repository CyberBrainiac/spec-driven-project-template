import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/auth/public.decorator.js';
import { parseEnv } from '../common/config/env.js';

export interface HealthData {
  status: 'ok';
  version: string;
}

/** The health route of the hosts and the container checks (openspec change 261208-1519). */
@Controller('health')
export class HealthController {
  // Public: a host has no session, and the route gives no user data (SEC-01.3, HR2).
  @Public()
  // No rate limit: a host checks every few seconds from one address (HR3).
  @SkipThrottle()
  @Get()
  check(): HealthData {
    return { status: 'ok', version: parseEnv().APP_VERSION };
  }
}
