import type { UserRole } from '@/api/types';

export const ROLE_META: Record<
  UserRole,
  { label: string; color: 'primary' | 'warning' | 'default' }
> = {
  admin: { label: 'Admin', color: 'primary' },
  operator: { label: 'Operator', color: 'warning' },
  viewer: { label: 'Viewer', color: 'default' },
};
