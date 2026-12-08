import { ERROR_TABLE } from "@repo/shared";
import { ApiError } from "../api/api-error";

// The text of an error for the customer (openspec change 261203-1043, EM1).
// Overview: docs/frontend-error-handling.md §5.2.

/** Gives the text of an error for the customer. The checks run in the order of EM1. */
export function getErrorMessage(error: unknown): string {
  // The message of a bug is for the developer.
  if (!(error instanceof ApiError))
    return ERROR_TABLE.INTERNAL_SERVER_ERROR.message;
  // The back app writes 4xx messages for the customer.
  if (error.status >= 400 && error.status < 500) return error.message;
  // No response: the API layer set the default message of NETWORK_ERROR or TIMEOUT.
  if (error.status === 0) return error.message;
  // In development, the back app sends the real message of a 500, with internal details.
  return ERROR_TABLE[error.code].message;
}
