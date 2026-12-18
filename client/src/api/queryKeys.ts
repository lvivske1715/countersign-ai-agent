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
};
