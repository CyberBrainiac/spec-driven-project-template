import { Logger } from '@nestjs/common';
import { ShutdownLog } from './shutdown-log.js';

// Unit tests of change 261208-1518. Names come from
// openspec/changes/261208-1518-graceful-shutdown/specs/back-lifecycle/spec.md.

let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Shutdown log', () => {
  it('Start of a stop with a signal is logged', () => {
    new ShutdownLog().beforeApplicationShutdown('SIGTERM');

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith('Back is stopping (SIGTERM)');
    expect((logSpy.mock.contexts[0] as Logger)['context']).toBe('Shutdown');
  });

  it('End of a stop is logged', () => {
    new ShutdownLog().onApplicationShutdown('SIGTERM');

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith('Back stopped');
    expect((logSpy.mock.contexts[0] as Logger)['context']).toBe('Shutdown');
  });
});
