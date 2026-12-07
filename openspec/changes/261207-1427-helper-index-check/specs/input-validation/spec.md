# Delta for input-validation

## ADDED Requirements

### Requirement: Prototype key search

`findPrototypeKey()` of `@repo/shared` SHALL give the path of the first own key `__proto__`, `constructor` or `prototype` at any depth of a value. It SHALL give `undefined` when the value has no such key.

#### Scenario: Nested prototype key gives its path

- **WHEN** a unit test calls `findPrototypeKey()` with `JSON.parse('{"tags":[{"__proto__":{"isAdmin":true}}]}')`
- **THEN** the result is `'tags.0.__proto__'`

#### Scenario: Constructor key gives its path

- **WHEN** a unit test calls `findPrototypeKey({ filter: { title: 'a', constructor: { name: 'x' } } })`
- **THEN** the result is `'filter.constructor'`

#### Scenario: Value with no prototype key gives undefined

- **WHEN** a unit test calls `findPrototypeKey({ name: 'Ada', tags: ['a'] })`
- **THEN** the result is `undefined`
- **AND** `findPrototypeKey('text')` and `findPrototypeKey(null)` are `undefined`
