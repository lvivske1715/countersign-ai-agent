export const apiPaths = {
  auth: {
    login: () => '/auth/login',
    me: () => '/auth/me',
    logout: () => '/auth/logout',
  },
  workspace: {
    members: () => '/workspace/members',
    roles: () => '/workspace/roles',
    spendCap: () => '/workspace/spend-cap',
  },
  runs: {
    list: () => '/runs',
    config: () => '/runs/config',
    detail: (id: string) => `/runs/${encodeURIComponent(id)}`,
    cancel: (id: string) => `/runs/${encodeURIComponent(id)}/cancel`,
  },
  approvals: {
    list: () => '/approvals',
    decision: (stepId: string) => `/approvals/${encodeURIComponent(stepId)}/decision`,
  },
  tools: {
    list: () => '/tools',
    policy: (name: string) => `/tools/${encodeURIComponent(name)}/policy`,
    test: (name: string) => `/tools/${encodeURIComponent(name)}/test`,
  },
  crm: {
    contacts: () => '/crm/contacts',
    tasks: () => '/crm/tasks',
    bookings: () => '/crm/bookings',
    openings: () => '/crm/bookings/openings',
    emails: () => '/crm/emails',
  },
};
