import { SetMetadata } from '@nestjs/common';

export const ROLES = 'roles';

/** The session user needs one of the roles (SEC-01.4) (openspec change 261207-1137, AG4). */
export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles);
