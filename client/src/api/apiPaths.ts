export const apiPaths = {
  auth: {
    login: () => '/auth/login',
    me: () => '/auth/me',
    logout: () => '/auth/logout',
  },
  workspace: {
    members: () => '/workspace/members',
    roles: () => '/workspace/roles',
  },
};
