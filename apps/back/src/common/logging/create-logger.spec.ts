import { createLogger } from './create-logger.js';

// Unit tests of change 261208-1522. Names come from
// openspec/changes/261208-1522-json-logs/specs/back-logging/spec.md.

let writeSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** The text of the one call of `process.stdout.write`. */
function written(): string {
  expect(writeSpy).toHaveBeenCalledTimes(1);
  return String(writeSpy.mock.calls[0]?.[0]);
}

describe('Log format', () => {
  it('JSON format writes one JSON line', () => {
    createLogger('json').log('Back is running', 'Bootstrap');

    const text = written();
    expect(text.endsWith('\n')).toBe(true);
    expect(text.trimEnd()).not.toContain('\n');
    expect(JSON.parse(text)).toMatchObject({
      level: 'log',
      context: 'Bootstrap',
      message: 'Back is running',
    });
  });

  it('Text format writes a text line', () => {
    createLogger('text').log('Back is running', 'Bootstrap');

    const text = written();
    expect(text).toContain('[Bootstrap]');
    expect(text).toContain('Back is running');
    expect(() => JSON.parse(text) as unknown).toThrow();
  });
});
