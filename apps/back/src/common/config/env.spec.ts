import { EnvError, parseEnv } from './env.js';

// Unit tests of change 261207-1139. Names come from
// openspec/specs/back-config/spec.md, and of the changes that add a variable
// (261208-1519 and later).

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
    expect(parseEnv({})).toMatchObject({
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

describe('App version variable', () => {
  it('Missing version is unknown (SEC-07.3)', () => {
    expect(parseEnv({})).toMatchObject({ APP_VERSION: 'unknown' });
  });

  it('Wrong version stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ APP_VERSION: 'v1 <script>' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('APP_VERSION');
  });
});

describe('Trusted proxy variable', () => {
  it('Missing proxy count is 0 (SEC-07.3)', () => {
    expect(parseEnv({})).toMatchObject({ TRUST_PROXY: 0 });
  });

  it('Wrong proxy count stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ TRUST_PROXY: 'true' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('TRUST_PROXY');
  });
});

describe('Log format variable', () => {
  it('Missing log format is text (SEC-07.3)', () => {
    expect(parseEnv({})).toMatchObject({ LOG_FORMAT: 'text' });
  });

  it('Wrong log format stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ LOG_FORMAT: 'xml' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('LOG_FORMAT');
  });
});
