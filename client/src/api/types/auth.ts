export type UserRole = 'admin' | 'operator' | 'viewer';

export type Permission =
  | 'workspace:read'
  | 'runs:read'
  | 'runs:create'
  | 'runs:cancel'
  | 'approvals:decide'
  | 'tools:manage'
  | 'budget:manage';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  timezone: string;
  runSpendCapUsd: number;
}

export interface Session {
  user: User;
  workspace: Workspace;
  permissions: Permission[];
}

export interface LoginInput {
  email: string;
  password: string;
}
