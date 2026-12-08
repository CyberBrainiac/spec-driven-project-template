import { ErrorCodes } from '@repo/shared';
import { CustomException } from '../errors/custom.exception.js';

export type OutboundRefusal =
  | 'PROTOCOL_NOT_ALLOWED'
  | 'HOST_NOT_ALLOWED'
  | 'PRIVATE_ADDRESS'
  | 'TOO_MANY_REDIRECTS'
  | 'TIMEOUT'
  | 'RESPONSE_TOO_LARGE'
  | 'INVALID_RESPONSE';

/**
 * A refused or failed outbound request: `502 EXTERNAL_API_ERROR`. `reason` is for the log only:
 * the error response does not have it (SEC-10.1) (openspec change 261207-1140, OR8).
 */
export class OutboundRequestError extends CustomException {
  constructor(
    readonly reason: OutboundRefusal,
    target: string,
    cause?: unknown,
  ) {
    super(
      ErrorCodes.EXTERNAL_API_ERROR,
      `Outbound request ${reason}: ${target}`,
      {
        cause,
      },
    );
  }
}
