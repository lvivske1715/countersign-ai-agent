import type { UserRole } from './roles';

export const TOOL_KINDS = ['read', 'write'] as const;
export type ToolKind = (typeof TOOL_KINDS)[number];

export const TOOL_CATEGORIES = ['crm', 'calendar', 'email'] as const;
export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const TOOL_ROLES = ['admin', 'operator'] as const satisfies readonly UserRole[];
export type ToolRole = (typeof TOOL_ROLES)[number];

export const TOOL_ACCESS_DENIALS = [
  'ACCOUNT_INACTIVE',
  'NO_RUN_PERMISSION',
  'TOOL_DISABLED',
  'ROLE_NOT_ALLOWED',
] as const;
export type ToolAccessDenial = (typeof TOOL_ACCESS_DENIALS)[number];
