import type { OpeningsParams, TaskStatus } from './types';

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    session: () => ['auth', 'session'] as const,
  },
  workspace: {
    all: ['workspace'] as const,
    members: () => ['workspace', 'members'] as const,
    roles: () => ['workspace', 'roles'] as const,
  },
  tools: {
    all: ['tools'] as const,
    list: () => ['tools', 'list'] as const,
  },
  crm: {
    all: ['crm'] as const,
    contacts: (search: string) => ['crm', 'contacts', search] as const,
    tasks: (status?: TaskStatus) => ['crm', 'tasks', status ?? 'all'] as const,
    bookings: () => ['crm', 'bookings'] as const,
    openings: (params: OpeningsParams) => ['crm', 'openings', params] as const,
    emails: () => ['crm', 'emails'] as const,
  },
};
