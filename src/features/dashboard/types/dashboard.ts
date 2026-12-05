import type { User } from '@/features/users/types/user';

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  newUsersThisMonth: number;
  activeRate: number;
}

export type DashboardActivityType =
  'user.created' | 'user.updated' | 'user.deleted' | 'auth.login' | 'auth.password_changed';

export interface DashboardActivity {
  id: string;
  type: DashboardActivityType;
  actorName: string;
  targetName?: string;
  message: string;
  timestamp: string;
}

export interface RoleBreakdown {
  roleId: string;
  roleCode: string;
  roleName: string;
  count: number;
}

export interface DashboardSummary {
  stats: DashboardStats;
  recentUsers: User[];
  activity: DashboardActivity[];
  roleBreakdown: RoleBreakdown[];
}
