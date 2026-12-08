import { parseRetryAfter } from './http.js';

// Unit tests of change 261207-1437 (MH3). Names come from
// openspec/changes/261207-1437-move-helpers-to-shared/specs/shared-helpers/spec.md.

const now = Date.parse('Mon, 07 Dec 2026 12:00:00 GMT');

describe('Retry-After value', () => {
  it('Seconds become milliseconds', () => {
    expect(parseRetryAfter('30', now)).toBe(30000);
    expect(parseRetryAfter(' 5 ', now)).toBe(5000);
  });

  it('HTTP date gives the time from now', () => {
    expect(parseRetryAfter('Mon, 07 Dec 2026 12:00:30 GMT', now)).toBe(30000);
    expect(parseRetryAfter('Mon, 07 Dec 2026 11:59:00 GMT', now)).toBe(0);
  });

  it('Value that is not valid gives undefined', () => {
    for (const value of [null, 'soon', '']) {
      expect(parseRetryAfter(value, now)).toBeUndefined();
    }
  });
});
