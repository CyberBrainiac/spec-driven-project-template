import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { findPrototypeKey } from '@repo/shared';

/**
 * The global ValidationPipe: unknown fields, wrong types and prototype keys give
 * `400 VALIDATION_FAILED` (SEC-02.1, SEC-03.3, SEC-03.12) (openspec change 261207-1136, IV1, IV7).
 */
export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({ whitelist: true, forbidNonWhitelisted: true, transform: true });
  }

  override async transform(
    value: unknown,
    metadata: ArgumentMetadata,
  ): Promise<unknown> {
    // class-transformer drops `__proto__` and `constructor` with no error, so the whitelist does not see them.
    const key = findPrototypeKey(value);
    if (key)
      throw new BadRequestException([`property ${key} should not exist`]);
    return super.transform(value, metadata);
  }
}
