# Delta for front-config

## ADDED Requirements

### Requirement: Standalone output switch

`parseFrontEnv()` SHALL accept `NEXT_STANDALONE` `true` or no value. Each other value SHALL throw a `FrontEnvError` that names `NEXT_STANDALONE`. When the value is `true`, the config of `next.config.ts` SHALL have `output: 'standalone'`.

#### Scenario: Standalone switch gives the standalone output

- **GIVEN** `NEXT_PUBLIC_API_URL` is `http://localhost:3000` and `NEXT_STANDALONE` is `true`
- **WHEN** the test calls the default export of `next.config.ts` with `build`
- **THEN** the config has `output: 'standalone'` and an `outputFileTracingRoot`

#### Scenario: Wrong standalone switch stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'http://localhost:3000', NEXT_STANDALONE: 'yes' }, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_STANDALONE`
