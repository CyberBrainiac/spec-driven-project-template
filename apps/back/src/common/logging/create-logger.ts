import { ConsoleLogger } from '@nestjs/common';

export type LogFormat = 'text' | 'json';

/**
 * The logger of NestJS in the log format of LOG_FORMAT. `json` writes each entry as one
 * JSON line with level, pid, timestamp, context and message (openspec change 261208-1522, JL2).
 */
export function createLogger(format: LogFormat): ConsoleLogger {
  return new ConsoleLogger({ json: format === 'json' });
}
