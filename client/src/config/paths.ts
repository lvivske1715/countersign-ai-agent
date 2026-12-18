import { getLinksFromPaths } from '@/lib/getLinksFromPaths';

export const Paths = {
  index: '/',
  login: 'login',
  agent: {
    index: 'agent',
  },
  runs: {
    index: 'runs',
  },
  approvals: {
    index: 'approvals',
  },
  tools: {
    index: 'tools',
  },
  crm: {
    index: 'crm',
    contacts: 'contacts',
    tasks: 'tasks',
    calendar: 'calendar',
    outbox: 'outbox',
  },
} as const;

export const Links = getLinksFromPaths(Paths);
