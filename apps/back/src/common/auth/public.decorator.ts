import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** The route needs no session. Give the reason in the spec (SEC-01.3) (openspec change 261207-1137, AG3). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
