# back-logging

## Purpose

The back app writes its log as text for people or as JSON lines for a log service.

Shared data of the examples:

For the requirement "Log format":

- The unit tests watch `process.stdout.write` with `vi.spyOn()`.

## Requirements

### Requirement: Log format

`createLogger('json')` SHALL return a logger that writes each entry as one JSON object on one line, with `level`, `timestamp`, `context` and `message`. `createLogger('text')` SHALL return the text logger of NestJS.

#### Scenario: JSON format writes one JSON line

- **WHEN** the logger of `createLogger('json')` calls `log('Back is running', 'Bootstrap')`
- **THEN** `process.stdout.write` gets one text that ends with one line break
- **AND** `JSON.parse()` of the text gives an object with `level: 'log'`, `context: 'Bootstrap'` and `message: 'Back is running'`

#### Scenario: Text format writes a text line

- **WHEN** the logger of `createLogger('text')` calls `log('Back is running', 'Bootstrap')`
- **THEN** the text of `process.stdout.write` has `[Bootstrap]` and `Back is running`
- **AND** `JSON.parse()` of the text throws
