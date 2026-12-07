import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/**
 * Refuses a request that the browser marks as cross-site, except a GET or HEAD link
 * (SEC-01.12) (openspec change 261207-1138, CS3). A client with no Sec-Fetch-Site passes.
 */
@Injectable()
export class CrossSiteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.get('sec-fetch-site') !== 'cross-site') return true;
    const isLink =
      (request.method === 'GET' || request.method === 'HEAD') &&
      request.get('sec-fetch-mode') === 'navigate';
    if (isLink) return true;
    throw new ForbiddenException('Cross-site request');
  }
}
