import { Injectable, Logger } from '@nestjs/common';
import type {
  BeforeApplicationShutdown,
  OnApplicationShutdown,
} from '@nestjs/common';

/**
 * Logs the start and the end of a stop, so a normal stop is not read as a crash
 * (openspec change 261208-1518, GS2).
 */
@Injectable()
export class ShutdownLog
  implements BeforeApplicationShutdown, OnApplicationShutdown
{
  private readonly logger = new Logger('Shutdown');

  beforeApplicationShutdown(signal?: string): void {
    this.logger.log(`Back is stopping (${signal ?? 'app.close'})`);
  }

  onApplicationShutdown(): void {
    this.logger.log('Back stopped');
  }
}
