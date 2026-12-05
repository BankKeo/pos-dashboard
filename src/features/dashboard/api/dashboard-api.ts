import { startOfMonth } from 'date-fns';

import { isMockApi } from '@/app/config/env';
import { usersApi } from '@/features/users/api/users-api';
import type { Role, User } from '@/features/users/types/user';
import { api } from '@/lib/axios';
import { endpoints } from '@/services/api/endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  DashboardActivity,
  DashboardActivityType,
  DashboardSummary,
  RoleBreakdown,
} from '../types/dashboard';

interface AuditLogEntry {
  id: string;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  details: unknown;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username: string;
  } | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function auditUsername(log: AuditLogEntry): string | undefined {
  if (!isRecord(log.details)) {
    return undefined;
  }

  return typeof log.details.username === 'string' ? log.details.username : undefined;
}

function auditType(log: AuditLogEntry): DashboardActivityType {
  if (log.module === 'auth' && log.action === 'login') {
    return 'auth.login';
  }

  if (log.module === 'auth' && log.action === 'change_password') {
    return 'auth.password_changed';
  }

  if (log.module === 'users' && log.action === 'create') {
    return 'user.created';
  }

  if (log.module === 'users' && log.action === 'delete') {
    return 'user.deleted';
  }

  return 'user.updated';
}

function auditMessage(log: AuditLogEntry): string {
  const actor = log.user?.name ?? 'System';
  const username = auditUsername(log);
  const target = username ? `@${username}` : 'a user';

  if (log.module === 'auth' && log.action === 'login') {
    return `${actor} signed in from the admin console`;
  }

  if (log.module === 'auth' && log.action === 'change_password') {
    return `${actor} changed their password`;
  }

  if (log.module === 'users') {
    switch (log.action) {
      case 'create':
        return `${actor} created ${target}`;
      case 'update':
        return `${actor} updated ${target}`;
      case 'activate':
        return `${actor} activated ${target}`;
      case 'deactivate':
        return `${actor} deactivated ${target}`;
      case 'delete':
        return `${actor} deleted ${target}`;
      case 'reset_password':
        return `${actor} reset the password for ${target}`;
      default:
        break;
    }
  }

  return `${actor} performed ${log.action.replaceAll('_', ' ')} in ${log.module}`;
}

async function fetchAuditLogs(module: string, signal?: AbortSignal): Promise<AuditLogEntry[]> {
  const { data } = await api.get<PaginatedResponse<AuditLogEntry>>(endpoints.auditLogs.list, {
    params: { page: 1, limit: 8, module },
    signal,
  });

  return data.data;
}

async function fetchActivity(signal?: AbortSignal): Promise<DashboardActivity[]> {
  const [authLogs, userLogs] = await Promise.all([
    fetchAuditLogs('auth', signal).catch((error: unknown) => {
      if (signal?.aborted) {
        throw error;
      }

      return [] as AuditLogEntry[];
    }),
    fetchAuditLogs('users', signal).catch((error: unknown) => {
      if (signal?.aborted) {
        throw error;
      }

      return [] as AuditLogEntry[];
    }),
  ]);

  return [...authLogs, ...userLogs]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 8)
    .map((log) => {
      const username = auditUsername(log);
      const actorName = log.user?.name ?? 'System';

      return {
        id: log.id,
        type: auditType(log),
        actorName,
        targetName: username,
        message: auditMessage(log),
        timestamp: log.createdAt,
      } satisfies DashboardActivity;
    });
}

function roleBreakdownFromUsers(users: User[]): RoleBreakdown[] {
  const counts = new Map<string, RoleBreakdown>();

  for (const user of users) {
    for (const role of user.roles) {
      const existing = counts.get(role.id);

      if (existing) {
        existing.count += 1;
      } else {
        counts.set(role.id, {
          roleId: role.id,
          roleCode: role.code,
          roleName: role.name,
          count: 1,
        });
      }
    }
  }

  return [...counts.values()].sort((left, right) => right.count - left.count);
}

function buildRoleBreakdown(roles: Role[] | null, users: User[]): RoleBreakdown[] {
  if (!roles) {
    return roleBreakdownFromUsers(users);
  }

  return roles
    .map((role) => ({
      roleId: role.id,
      roleCode: role.code,
      roleName: role.name,
      count:
        role._count?.users ??
        users.filter((user) => user.roles.some((userRole) => userRole.id === role.id)).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) => right.count - left.count);
}

async function liveSummary(signal?: AbortSignal): Promise<DashboardSummary> {
  const allUsers = await usersApi.list(
    {
      page: 1,
      limit: 100,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    },
    signal,
  );

  const [activeUsers, roles, activity] = await Promise.all([
    usersApi.list(
      {
        page: 1,
        limit: 1,
        isActive: true,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      },
      signal,
    ),
    usersApi.roles(signal).catch((error: unknown) => {
      if (signal?.aborted) {
        throw error;
      }

      return null;
    }),
    fetchActivity(signal),
  ]);

  const totalUsers = allUsers.meta.total;
  const activeCount = activeUsers.meta.total;
  const monthStart = startOfMonth(new Date()).getTime();
  const recentUsers = allUsers.data.slice(0, 5);

  return {
    stats: {
      totalUsers,
      activeUsers: activeCount,
      inactiveUsers: Math.max(0, totalUsers - activeCount),
      newUsersThisMonth: allUsers.data.filter(
        (user) => new Date(user.createdAt).getTime() >= monthStart,
      ).length,
      activeRate: totalUsers === 0 ? 0 : Math.round((activeCount / totalUsers) * 100),
    },
    recentUsers,
    activity,
    roleBreakdown: buildRoleBreakdown(roles, allUsers.data),
  };
}

export const dashboardApi = {
  async summary(signal?: AbortSignal): Promise<DashboardSummary> {
    if (isMockApi) {
      const { data } = await api.get<ApiResponse<DashboardSummary>>(endpoints.dashboard.summary, {
        signal,
      });

      return data.data;
    }

    return liveSummary(signal);
  },
};
