# Delta for error-handling

## MODIFIED Requirements

### Requirement: Code of an HTTP exception

For an `HttpException` that is not a `CustomException`, the `AppError` SHALL keep the status of the exception. `toAppError()` SHALL use the first rule of this table that agrees with the exception:

| #   | The exception                                                 | Code                                                           |
| --- | ------------------------------------------------------------- | -------------------------------------------------------------- |
| 1   | The status is not in the range 400–599.                       | `INTERNAL_SERVER_ERROR`, and the status becomes 500.           |
| 2   | `errorCode` of the exception is a code of `ERROR_TABLE`.      | That code                                                      |
| 3   | The message of the response is a list, and the status is 400. | `VALIDATION_FAILED`                                            |
| 4   | `CODE_BY_STATUS` has the status.                              | The code of `CODE_BY_STATUS`                                   |
| 5   | Each other status                                             | `BAD_REQUEST` for 400–499, `INTERNAL_SERVER_ERROR` for 500–599 |

The retry flag SHALL come from the row of the code in `ERROR_TABLE`.

#### Scenario: HTTP exception with a status in the table

- **GIVEN** the code throws `new ForbiddenException()`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'FORBIDDEN'`, `status: 403`, `message: 'Forbidden'` and `type: 'ForbiddenException'`

#### Scenario: HTTP exception with a status not in the table

- **GIVEN** the code throws `new UnprocessableEntityException()`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'BAD_REQUEST'` and `status: 422`

#### Scenario: HTTP exception with a known error code

- **GIVEN** the code throws `new NotFoundException('Vacancy 42 not found', { errorCode: 'RESOURCE_NOT_FOUND' })`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'RESOURCE_NOT_FOUND'` and `status: 404`

#### Scenario: HTTP exception with an unknown error code

- **GIVEN** the code throws `new NotFoundException('Vacancy 42 not found', { errorCode: 'NO_SUCH_CODE' })`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'NOT_FOUND'` and `status: 404`

#### Scenario: HTTP exception with a status out of range

- **GIVEN** the code throws `new HttpException('Moved', 302)`
- **WHEN** `toAppError()` converts the exception
- **THEN** the `AppError` has `code: 'INTERNAL_SERVER_ERROR'` and `status: 500`
