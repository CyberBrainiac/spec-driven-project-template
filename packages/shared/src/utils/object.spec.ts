import { findPrototypeKey } from './object.js';

// Unit tests of change 261207-1427 (HC6). Names come from
// openspec/changes/261207-1427-helper-index-check/specs/input-validation/spec.md.

describe('Prototype key search', () => {
  it('Nested prototype key gives its path', () => {
    const value: unknown = JSON.parse(
      '{"tags":[{"__proto__":{"isAdmin":true}}]}',
    );

    expect(findPrototypeKey(value)).toBe('tags.0.__proto__');
  });

  it('Constructor key gives its path', () => {
    expect(
      findPrototypeKey({ filter: { title: 'a', constructor: { name: 'x' } } }),
    ).toBe('filter.constructor');
  });

  it('Value with no prototype key gives undefined', () => {
    expect(findPrototypeKey({ name: 'Ada', tags: ['a'] })).toBeUndefined();
    expect(findPrototypeKey('text')).toBeUndefined();
    expect(findPrototypeKey(null)).toBeUndefined();
  });
});
