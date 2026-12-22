import type { ApprovalView, OpeningsParams, RunsParams, TaskStatus } from './types';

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
  runs: {
    all: ['runs'] as const,
    lists: () => ['runs', 'list'] as const,
    list: (params: RunsParams) => ['runs', 'list', params] as const,
    detail: (id: string) => ['runs', 'detail', id] as const,
    config: () => ['runs', 'config'] as const,
  },
  approvals: {
    all: ['approvals'] as const,
    list: (view: ApprovalView) => ['approvals', 'list', view] as const,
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
