export const USER_ROLES = ['admin', 'operator', 'viewer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * Every action the API exposes maps to one of these. Routes check them on the server
 * (`requirePermission`), so hiding a button in the UI is never the only guard.
 */
export const PERMISSIONS = [
  'workspace:read',
  'runs:read',
  'runs:create',
  'runs:cancel',
  'approvals:decide',
  'tools:manage',
  'budget:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  operator: ['workspace:read', 'runs:read', 'runs:create', 'runs:cancel', 'approvals:decide'],
  viewer: ['workspace:read', 'runs:read'],
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Configures tools, permissions and spending limits. Can do everything an operator can.',
  operator: 'Starts agent runs and approves or rejects the actions that change data.',
  viewer: 'Reads run logs and audit trails. Cannot start runs or approve actions.',
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  'workspace:read': 'View workspace and members',
  'runs:read': 'Read run logs',
  'runs:create': 'Start agent runs',
  'runs:cancel': 'Cancel running agents',
  'approvals:decide': 'Approve or reject actions',
  'tools:manage': 'Manage tool permissions',
  'budget:manage': 'Set spending limits',
};

export function hasPermission(role: UserRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}
