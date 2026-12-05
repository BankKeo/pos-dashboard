export const endpoints = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
    changePassword: '/auth/change-password',
  },
  dashboard: {
    summary: '/dashboard/summary',
  },
  users: {
    list: '/users',
    detail: (userId: string) => `/users/${userId}`,
    activate: (userId: string) => `/users/${userId}/activate`,
    deactivate: (userId: string) => `/users/${userId}/deactivate`,
    resetPassword: (userId: string) => `/users/${userId}/password`,
  },
  roles: {
    list: '/roles',
  },
  stores: {
    list: '/stores',
  },
  auditLogs: {
    list: '/audit-logs',
  },
} as const;
