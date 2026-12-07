import { HTTP_STATUS_MESSAGES } from './http-status-messages.js';

// The error codes of the apps (openspec change 261124-0853, EH1).

export const ErrorCodes = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS: 'RESOURCE_ALREADY_EXISTS',
  // A body over the limit (openspec change 261207-1135, HH3).
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  // A body that is not JSON (openspec change 261207-1138, CS2).
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  TIMEOUT: 'TIMEOUT',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  // Only the front app makes it: no response came (openspec change 261201-1412, AC6).
  NETWORK_ERROR: 'NETWORK_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export interface ErrorDefinition {
  /** The HTTP status of the code. */
  status: number;
  /** The default message, for the customer. */
  message: string;
  /** True: the same request can work later. */
  retryable: boolean;
}

/** Gives the text of a status that HTTP_STATUS_MESSAGES always has. */
function statusText(status: number): string {
  return HTTP_STATUS_MESSAGES[status] ?? '';
}

/** The one source of each error code: status, default message, retry flag. */
export const ERROR_TABLE: Readonly<Record<ErrorCode, ErrorDefinition>> = {
  BAD_REQUEST: { status: 400, message: statusText(400), retryable: false },
  VALIDATION_FAILED: {
    status: 400,
    message: 'The request data is not valid.',
    retryable: false,
  },
  UNAUTHORIZED: { status: 401, message: statusText(401), retryable: false },
  FORBIDDEN: { status: 403, message: statusText(403), retryable: false },
  NOT_FOUND: { status: 404, message: statusText(404), retryable: false },
  RESOURCE_NOT_FOUND: {
    status: 404,
    message: 'The item was not found.',
    retryable: false,
  },
  RESOURCE_ALREADY_EXISTS: {
    status: 409,
    message: 'The item already exists.',
    retryable: false,
  },
  PAYLOAD_TOO_LARGE: {
    status: 413,
    message: statusText(413),
    retryable: false,
  },
  UNSUPPORTED_MEDIA_TYPE: {
    status: 415,
    message: statusText(415),
    retryable: false,
  },
  TOO_MANY_REQUESTS: { status: 429, message: statusText(429), retryable: true },
  INTERNAL_SERVER_ERROR: {
    status: 500,
    message: statusText(500),
    retryable: false,
  },
  EXTERNAL_API_ERROR: {
    status: 502,
    message: statusText(502),
    retryable: true,
  },
  TIMEOUT: { status: 504, message: statusText(504), retryable: true },
  SERVICE_UNAVAILABLE: {
    status: 503,
    message: statusText(503),
    retryable: true,
  },
  NETWORK_ERROR: {
    status: 503,
    message: 'Cannot reach the server. Try again later.',
    retryable: true,
  },
};

/** The default code of a status. */
export const CODE_BY_STATUS: Readonly<Partial<Record<number, ErrorCode>>> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'RESOURCE_ALREADY_EXISTS',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_SERVER_ERROR',
  502: 'EXTERNAL_API_ERROR',
  503: 'SERVICE_UNAVAILABLE',
  504: 'TIMEOUT',
};

/** True when the value is a key of ERROR_TABLE. */
export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERROR_TABLE, value);
}
