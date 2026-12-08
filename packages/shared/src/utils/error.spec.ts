import { errorType } from './error.js';

// Unit tests of change 261207-1437 (MH3). Names come from
// openspec/changes/261207-1437-move-helpers-to-shared/specs/shared-helpers/spec.md.

describe('Error type name', () => {
  it('DOMException gives its name', () => {
    const error = new DOMException(
      'The request took too long.',
      'TimeoutError',
    );

    expect(errorType(error)).toBe('TimeoutError');
  });

  it('Error gives its class name', () => {
    class ParseError extends Error {}

    expect(errorType(new ParseError('x'))).toBe('ParseError');
    expect(errorType(new TypeError('x'))).toBe('TypeError');
  });
});
