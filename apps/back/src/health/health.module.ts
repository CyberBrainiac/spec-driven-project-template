import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';

// The health route (openspec change 261208-1519, HR1).
@Module({ controllers: [HealthController] })
export class HealthModule {}
