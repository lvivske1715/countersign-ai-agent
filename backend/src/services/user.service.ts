import { type Permission, ROLE_PERMISSIONS, type UserRole } from '../constants/roles';
import type { User } from '../models';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export function permissionsOf(user: User): Permission[] {
  return [...ROLE_PERMISSIONS[user.role as UserRole]];
}
