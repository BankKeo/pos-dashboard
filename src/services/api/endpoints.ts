export const endpoints = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  dashboard: {
    summary: '/dashboard/summary',
  },
  users: {
    list: '/users',
    detail: (userId: string) => `/users/${userId}`,
  },
  roles: {
    list: '/roles',
  },
} as const;
