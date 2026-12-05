import { useState } from 'react';

import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  KeyRound,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  UserRound,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { getApiErrorMessage, getApiErrorStatus } from '@/lib/api-error';
import { DEFAULT_USERS_SEARCH } from '@/features/users/schemas/user-schemas';
import { formatDate, formatDateTime, formatRelative } from '@/lib/utils';
import { useDeleteUser, useSetUserActive, useUser } from '../hooks/use-users';
import { ResetPasswordDialog } from './reset-password-dialog';
import { UserFormDialog } from './user-form-dialog';
import { UserRoleBadges, UserStatusBadge } from './user-badges';

export function UserDetailPage({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const userQuery = useUser(userId);
  const deleteUser = useDeleteUser();
  const setUserActive = useSetUserActive();
  const user = userQuery.data;
  const permissions = currentUser?.permissions ?? [];
  const canUpdate = permissions.includes('users.update');
  const canDelete = permissions.includes('users.delete');
  const isSelf = Boolean(user && currentUser?.id === user.id);

  const handleDelete = async () => {
    if (!user) {
      return;
    }

    try {
      await deleteUser.mutateAsync(user.id);
      toast.success('User deleted', { description: `${user.name} was removed.` });
      setDeleteOpen(false);
      await navigate({ to: '/dashboard/users', search: DEFAULT_USERS_SEARCH });
    } catch (error) {
      toast.error('Could not delete user', {
        description: getApiErrorMessage(error, 'Please try again.'),
      });
    }
  };

  const handleSetActive = async () => {
    if (!user) {
      return;
    }

    const nextActive = !user.isActive;

    try {
      await setUserActive.mutateAsync({ userId: user.id, isActive: nextActive });
      toast.success(nextActive ? 'User activated' : 'User deactivated', {
        description: nextActive
          ? `${user.name} can sign in again.`
          : `${user.name} has been signed out.`,
      });
      setStatusOpen(false);
    } catch (error) {
      toast.error(nextActive ? 'Could not activate user' : 'Could not deactivate user', {
        description: getApiErrorMessage(error, 'Please try again.'),
      });
    }
  };

  if (userQuery.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-96 rounded-xl lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (userQuery.isError || !user) {
    const status = getApiErrorStatus(userQuery.error);
    const notFound = status === 404;

    return (
      <ErrorState
        title={notFound ? 'User not found' : 'Could not load user'}
        message={
          notFound
            ? 'This account may have been removed or you may not have access to it.'
            : getApiErrorMessage(userQuery.error, 'Please try again.')
        }
        onRetry={notFound ? undefined : () => void userQuery.refetch()}
        action={
          <Button variant={notFound ? 'default' : 'outline'} asChild>
            <Link to="/dashboard/users" search={DEFAULT_USERS_SEARCH}>
              <ArrowLeft />
              Back to users
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
        <Link to="/dashboard/users" search={DEFAULT_USERS_SEARCH}>
          <ArrowLeft />
          Back to users
        </Link>
      </Button>

      <PageHeader
        title={user.name}
        description={`@${user.username} · ${user.email}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canUpdate ? (
              <Button onClick={() => setEditOpen(true)}>
                <Pencil />
                Edit user
              </Button>
            ) : null}
            {canUpdate || canDelete ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="More user actions">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {canUpdate ? (
                    <DropdownMenuItem onClick={() => setResetOpen(true)}>
                      <KeyRound />
                      Reset password
                    </DropdownMenuItem>
                  ) : null}
                  {canUpdate ? (
                    <DropdownMenuItem
                      disabled={isSelf && user.isActive}
                      onClick={() => setStatusOpen(true)}
                    >
                      {user.isActive ? <UserX /> : <UserCheck />}
                      {user.isActive ? 'Deactivate user' : 'Activate user'}
                    </DropdownMenuItem>
                  ) : null}
                  {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
                  {canDelete ? (
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={isSelf}
                      onClick={() => setDeleteOpen(true)}
                    >
                      <Trash2 />
                      Delete user
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit">
          <CardContent className="space-y-6 pt-2">
            <div className="flex flex-col items-center gap-3 text-center">
              <UserAvatar name={user.name} className="size-20 text-xl" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">{user.name}</h2>
                <p className="text-muted-foreground text-sm">@{user.username}</p>
              </div>
              <UserStatusBadge isActive={user.isActive} />
              <UserRoleBadges roles={user.roles} />
            </div>

            <Separator />

            <dl className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-muted-foreground text-xs">Email</dt>
                  <dd className="break-all">{user.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-muted-foreground text-xs">Phone</dt>
                  <dd>{user.phone ?? 'Not provided'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock3 className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-muted-foreground text-xs">Last login</dt>
                  <dd>
                    {user.lastLoginAt
                      ? `${formatRelative(user.lastLoginAt)} (${formatDateTime(user.lastLoginAt)})`
                      : 'Never signed in'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-muted-foreground text-xs">Joined</dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Store className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-muted-foreground text-xs">Default store</dt>
                  <dd>
                    {user.stores.find((store) => store.id === user.defaultStoreId)?.name ??
                      'Not assigned'}
                  </dd>
                </div>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Access details</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="overview">
              <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="permissions">
                  Permissions
                  <Badge variant="secondary" className="ml-1 px-1.5 text-[10px]">
                    {user.permissions.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="stores">
                  Stores
                  <Badge variant="secondary" className="ml-1 px-1.5 text-[10px]">
                    {user.stores.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border p-4">
                    <p className="text-muted-foreground text-xs">Account status</p>
                    <div className="mt-2">
                      <UserStatusBadge isActive={user.isActive} />
                    </div>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-muted-foreground text-xs">Roles</p>
                    <div className="mt-2">
                      <UserRoleBadges roles={user.roles} />
                    </div>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-muted-foreground text-xs">Created</p>
                    <p className="mt-1 text-sm font-medium">{formatDateTime(user.createdAt)}</p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-muted-foreground text-xs">Last updated</p>
                    <p className="mt-1 text-sm font-medium">{formatDateTime(user.updatedAt)}</p>
                  </div>
                  <div className="rounded-lg border p-4 sm:col-span-2">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="text-muted-foreground mt-0.5 size-4" />
                      <div>
                        <p className="text-sm font-medium">Role-based access control</p>
                        <p className="text-muted-foreground text-sm">
                          This user inherits permissions from {user.roles.length}{' '}
                          {user.roles.length === 1 ? 'role' : 'roles'}. Update their roles to change
                          what they can access.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="permissions" className="mt-4">
                {user.permissions.length === 0 ? (
                  <EmptyState
                    icon={ShieldCheck}
                    title="No permissions"
                    description="Assign a role to grant this user access."
                    className="py-8"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {user.permissions.map((permission) => (
                      <Badge key={permission} variant="outline" className="font-mono font-normal">
                        {permission}
                      </Badge>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="stores" className="mt-4">
                {user.stores.length === 0 ? (
                  <EmptyState
                    icon={Store}
                    title="No stores assigned"
                    description="This user cannot access store data until a store is assigned."
                    className="py-8"
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {user.stores.map((store) => (
                      <div key={store.id} className="flex items-center gap-3 rounded-lg border p-4">
                        <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                          <Store className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{store.name}</p>
                          <p className="text-muted-foreground text-xs">{store.code}</p>
                        </div>
                        {store.id === user.defaultStoreId ? (
                          <Badge variant="secondary" className="ml-auto">
                            Default
                          </Badge>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <div className="text-muted-foreground flex items-center gap-2 text-xs">
        <UserRound className="size-3.5" />
        User ID: <span className="font-mono">{user.id}</span>
      </div>

      <UserFormDialog open={editOpen} onOpenChange={setEditOpen} user={user} />

      <ResetPasswordDialog open={resetOpen} onOpenChange={setResetOpen} user={user} />

      <ConfirmDialog
        open={statusOpen}
        onOpenChange={(open) => {
          if (!open && !setUserActive.isPending) {
            setStatusOpen(false);
          }
        }}
        title={user.isActive ? 'Deactivate user' : 'Activate user'}
        description={
          user.isActive ? (
            <>
              <strong>{user.name}</strong> will be signed out immediately and cannot sign in until
              reactivated.
            </>
          ) : (
            <>
              <strong>{user.name}</strong> will be able to sign in again.
            </>
          )
        }
        confirmLabel={user.isActive ? 'Deactivate user' : 'Activate user'}
        onConfirm={() => void handleSetActive()}
        isPending={setUserActive.isPending}
        destructive={user.isActive}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!open && !deleteUser.isPending) {
            setDeleteOpen(false);
          }
        }}
        title="Delete user"
        description={
          <>
            This permanently deletes <strong>{user.name}</strong> and revokes their access. This
            action cannot be undone.
          </>
        }
        confirmLabel="Delete user"
        onConfirm={() => void handleDelete()}
        isPending={deleteUser.isPending}
        destructive
      />
    </div>
  );
}
