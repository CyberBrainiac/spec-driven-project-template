# Delta for error-handling

The data of the examples is the shared data of the delta of change `261124-0853`.

## ADDED Requirements

### Requirement: Service unavailable exception

`toAppError()` SHALL convert an `HttpException` with the status 503 to an `AppError` with the code `SERVICE_UNAVAILABLE`, the status 503 and `retryable: true`. The code comes from `CODE_BY_STATUS` (rule 4 of the requirement "Code of an HTTP exception").

#### Scenario: Service unavailable exception

- **GIVEN** the code throws `new ServiceUnavailableException()`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'SERVICE_UNAVAILABLE'`, `status: 503` and `retryable: true`
