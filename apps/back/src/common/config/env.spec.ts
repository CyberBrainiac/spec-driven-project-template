import { EnvError, parseEnv } from './env.js';

// Unit tests of change 261207-1139. Names come from
// openspec/changes/261207-1139-back-env-validation/specs/back-config/spec.md.

/** The error that `run` throws. */
function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('No error was thrown');
}

describe('Env check at startup', () => {
  it('Missing values get defaults (SEC-07.3)', () => {
    expect(parseEnv({})).toEqual({
      PORT: 3000,
      CORS_ORIGIN: 'http://localhost:3001',
    });
  });

  it('Wrong port stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ PORT: 'abc' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('PORT');
  });

  it('Wrong origin stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ CORS_ORIGIN: 'https://app.example/path' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('CORS_ORIGIN');
  });

  it('Error message has no values (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ CORS_ORIGIN: 'secret-value-123' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).not.toContain('secret-value-123');
  });
});
