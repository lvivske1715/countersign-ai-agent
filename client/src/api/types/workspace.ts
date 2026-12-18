import type { Permission, User, UserRole } from './auth';

export interface MembersResponse {
  members: User[];
}

export interface RoleMatrix {
  permissions: { key: Permission; label: string }[];
  roles: { role: UserRole; description: string; permissions: Permission[] }[];
}
