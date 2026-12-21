import { MICROS_PER_USD } from '../constants/agent';
import {
  PERMISSION_LABELS,
  PERMISSIONS,
  type Permission,
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSIONS,
  USER_ROLES,
  type UserRole,
} from '../constants/roles';
import { User, type Workspace } from '../models';
import { type PublicUser, toPublicUser } from './user.service';

export interface PublicWorkspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  timezone: string;
  /** The most one agent run may spend. */
  runSpendCapUsd: number;
}

export function toPublicWorkspace(workspace: Workspace): PublicWorkspace {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    timezone: workspace.timezone,
    runSpendCapUsd: workspace.runSpendCapMicros / MICROS_PER_USD,
  };
}

const ROLE_ORDER = `CASE "role" WHEN 'admin' THEN 0 WHEN 'operator' THEN 1 ELSE 2 END`;

/** Members of the caller's workspace only. */
export async function listMembers(workspaceId: string): Promise<PublicUser[]> {
  const users = await User.findAll({
    where: { workspaceId, isActive: true },
    order: [
      [User.sequelize!.literal(ROLE_ORDER), 'ASC'],
      ['name', 'ASC'],
    ],
  });

  return users.map(toPublicUser);
}

export interface RoleMatrix {
  permissions: { key: Permission; label: string }[];
  roles: { role: UserRole; description: string; permissions: Permission[] }[];
}

export function getRoleMatrix(): RoleMatrix {
  return {
    permissions: PERMISSIONS.map((key) => ({ key, label: PERMISSION_LABELS[key] })),
    roles: USER_ROLES.map((role) => ({
      role,
      description: ROLE_DESCRIPTIONS[role],
      permissions: [...ROLE_PERMISSIONS[role]],
    })),
  };
}
