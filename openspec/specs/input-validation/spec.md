# input-validation

## Purpose

The back app checks each body, query and route parameter against its DTO before the handler runs. It limits the page size of each list.

Shared data of the examples:

- The `http` test builds the app with `createTestApp({ controllers: [ProbeController] })`.
- `POST /probe` takes a body with one field `name` (a text of 1 to 100 characters) and returns the body that it gets.
- `GET /probe` takes the query fields of `PageQueryDto` and `title` (a text), and returns the query that it gets.
- `NODE_ENV` is `test`.

## Requirements

### Requirement: Known fields only

The back app SHALL refuse a body, a query or a route parameter with a field that its DTO does not declare. The response SHALL be `400` with the error code `VALIDATION_FAILED`.

#### Scenario: Unknown field is rejected (SEC-02.1)

- **WHEN** the client sends `POST /probe` with the body `{ "name": "Ada", "isAdmin": true }`
- **THEN** the back app returns `400`
- **AND** the body has `metadata.errorCode: 'VALIDATION_FAILED'`

#### Scenario: Prototype key in a body is rejected (SEC-03.12)

- **WHEN** the client sends `POST /probe` with the JSON text `{ "name": "Ada", "__proto__": { "isAdmin": true } }`
- **THEN** the back app returns `400`
- **AND** `({}).isAdmin` is `undefined` in the test process after the request

#### Scenario: Valid body reaches the handler (SEC-02.1)

- **WHEN** the client sends `POST /probe` with the body `{ "name": "Ada" }`
- **THEN** the back app returns `201`
- **AND** `data` of the success response is `{ "name": "Ada" }`

### Requirement: Type of each input value

The back app SHALL refuse an input value that does not have the type of its DTO field. A text field SHALL NOT accept an object or an array.

#### Scenario: Object in a text filter is rejected (SEC-03.3)

- **WHEN** the client sends `GET /probe?title[contains]=a`
- **THEN** the back app returns `400`

#### Scenario: Array in a text filter is rejected (SEC-03.3)

- **WHEN** the client sends `GET /probe?title=a&title=b`
- **THEN** the back app returns `400`

### Requirement: Page size

A list query SHALL have `take` from 1 to 100 and `skip` from 0. When the query has no `take`, `take` SHALL be 20. When the query has no `skip`, `skip` SHALL be 0.

#### Scenario: Page size above the maximum is rejected (SEC-09.2)

- **WHEN** the client sends `GET /probe?take=10000`
- **THEN** the back app returns `400`
- **AND** the body has `metadata.errorCode: 'VALIDATION_FAILED'`

#### Scenario: Default page size (SEC-09.2)

- **WHEN** the client sends `GET /probe`
- **THEN** the back app returns `200`
- **AND** `data` has `take: 20` and `skip: 0` as numbers

### Requirement: No prototype accessor

The back app and its tests SHALL run with the Node option `--disable-proto=delete`.

#### Scenario: Tests run without the prototype accessor (SEC-03.15)

- **WHEN** a unit test reads `Object.hasOwn(Object.prototype, '__proto__')`
- **THEN** the value is `false`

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
