import { ShieldAlert, UserCheck, UserPlus, UserX, Users } from 'lucide-react';

import { Link } from '@tanstack/react-router';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { UserAvatar } from '@/components/shared/user-avatar';
import { CardsSkeleton } from '@/components/shared/loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { DEFAULT_USERS_SEARCH } from '@/features/users/schemas/user-schemas';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatDate, formatNumber } from '@/lib/utils';
import { Users as UsersIcon } from 'lucide-react';
import { useDashboardSummary } from '../hooks/use-dashboard';
import { StatCard } from './stat-card';
import { RecentActivity } from './recent-activity';
import { RoleDistribution } from './role-distribution';
import { UserRoleBadges, UserStatusBadge } from '@/features/users/components/user-badges';

export function DashboardOverview() {
  const { user } = useAuth();
  const canViewUsers = user?.permissions.includes('users.view') ?? false;
  const summaryQuery = useDashboardSummary(canViewUsers);
  const data = summaryQuery.data;
  const firstName = user?.name.split(' ')[0] ?? 'there';

  if (!canViewUsers) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description={`Signed in as ${user?.name ?? 'team member'}.`}
        />
        <EmptyState
          icon={ShieldAlert}
          title="Admin access required"
          description="Your role does not include permission to view team metrics. You can still manage your account from the profile menu."
        />
      </div>
    );
  }

  if (summaryQuery.isPending) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <CardsSkeleton />
        <div className="grid gap-6 lg:grid-cols-7">
          <Skeleton className="h-80 rounded-xl lg:col-span-4" />
          <Skeleton className="h-80 rounded-xl lg:col-span-3" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (summaryQuery.isError || !data) {
    return (
      <ErrorState
        title="Could not load the dashboard"
        message={getApiErrorMessage(summaryQuery.error, 'Please try again.')}
        onRetry={() => void summaryQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${firstName}. Here is what is happening across your team today.`}
        actions={
          <Button variant="outline" asChild>
            <Link to="/dashboard/users" search={DEFAULT_USERS_SEARCH}>
              <UsersIcon />
              Manage users
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total users"
          value={formatNumber(data.stats.totalUsers)}
          description={`${formatNumber(data.stats.newUsersThisMonth)} joined this month`}
          icon={Users}
        />
        <StatCard
          title="Active accounts"
          value={formatNumber(data.stats.activeUsers)}
          description={`${data.stats.activeRate}% of all users`}
          icon={UserCheck}
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          title="New this month"
          value={formatNumber(data.stats.newUsersThisMonth)}
          description="Team members who joined recently"
          icon={UserPlus}
          iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        />
        <StatCard
          title="Inactive accounts"
          value={formatNumber(data.stats.inactiveUsers)}
          description="Require review or reactivation"
          icon={UserX}
          iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <div className="lg:col-span-4">
          <RecentActivity activity={data.activity} />
        </div>
        <div className="lg:col-span-3">
          <RoleDistribution breakdown={data.roleBreakdown} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Newest team members</CardTitle>
          <CardDescription>The most recent accounts added to the workspace.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {data.recentUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No users yet"
              description="Create your first staff account to get started."
              className="mx-6"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">User</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentUsers.map((recentUser) => (
                  <TableRow key={recentUser.id}>
                    <TableCell className="pl-6">
                      <Link
                        to="/dashboard/users/$userId"
                        params={{ userId: recentUser.id }}
                        className="flex items-center gap-3 rounded-md hover:underline"
                      >
                        <UserAvatar name={recentUser.name} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{recentUser.name}</span>
                          <span className="text-muted-foreground block truncate text-xs">
                            {recentUser.email}
                          </span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <UserRoleBadges roles={recentUser.roles} limit={2} />
                    </TableCell>
                    <TableCell>
                      <UserStatusBadge isActive={recentUser.isActive} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(recentUser.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter className="justify-between border-t pt-4">
          <Badge variant="outline" className="font-normal">
            {formatNumber(data.stats.totalUsers)} total
          </Badge>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/dashboard/users" search={DEFAULT_USERS_SEARCH}>
              View all users
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
