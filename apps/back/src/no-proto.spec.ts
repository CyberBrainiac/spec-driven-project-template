// Unit test of change 261207-1136. Names come from
// openspec/changes/261207-1136-back-input-validation/specs/input-validation/spec.md.

describe('No prototype accessor', () => {
  it('Tests run without the prototype accessor (SEC-03.15)', () => {
    expect(Object.hasOwn(Object.prototype, '__proto__')).toBe(false);
  });
});
