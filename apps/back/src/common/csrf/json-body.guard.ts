import { Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/**
 * A request with a body must have the media type `application/json`, which an HTML form
 * cannot send (SEC-01.11) (openspec change 261207-1138, CS1).
 */
@Injectable()
export class JsonBodyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const hasBody =
      Number(request.get('content-length') ?? 0) > 0 ||
      request.get('transfer-encoding') !== undefined;
    if (!hasBody) return true;
    const mediaType = (request.get('content-type') ?? '')
      .split(';')[0]
      ?.trim()
      .toLowerCase();
    if (mediaType === 'application/json') return true;
    throw new UnsupportedMediaTypeException();
  }
}
