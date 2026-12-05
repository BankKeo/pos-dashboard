import { useEffect, useState } from 'react';

import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserRound,
  UserX,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { TableSkeleton } from '@/components/shared/loading';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { PAGE_SIZE_OPTIONS } from '@/lib/constants';
import { cn, formatDate, formatRelative } from '@/lib/utils';
import { useDeleteUser, useRoles, useSetUserActive, useStores, useUsers } from '../hooks/use-users';
import type { UsersSearch } from '../schemas/user-schemas';
import type { User, UserListParams, UserSortField } from '../types/user';
import { ResetPasswordDialog } from './reset-password-dialog';
import { UserFormDialog } from './user-form-dialog';
import { UserRoleBadges, UserStatusBadge } from './user-badges';

interface UsersPageProps {
  search: UsersSearch;
}

interface SortHeaderProps {
  label: string;
  field: UserSortField;
  currentField: UserSortField;
  order: 'asc' | 'desc';
  onSort: (field: UserSortField) => void;
}

function SortHeader({ label, field, currentField, order, onSort }: SortHeaderProps) {
  const active = currentField === field;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-muted-foreground hover:text-foreground -ml-3 h-8 gap-1 px-2"
      onClick={() => onSort(field)}
    >
      {label}
      {active ? (
        order === 'asc' ? (
          <ArrowUp className="size-3.5" />
        ) : (
          <ArrowDown className="size-3.5" />
        )
      ) : (
        <ArrowUpDown className="size-3.5 opacity-40" />
      )}
    </Button>
  );
}

export function UsersPage({ search }: UsersPageProps) {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState(search.search ?? '');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    user: User;
    isActive: boolean;
  } | null>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const permissions = currentUser?.permissions ?? [];
  const canCreate = permissions.includes('users.create');
  const canUpdate = permissions.includes('users.update');
  const canDelete = permissions.includes('users.delete');
  const canViewStores = permissions.includes('stores.view');
  const rolesQuery = useRoles();
  const storesQuery = useStores(canViewStores);
  const deleteUser = useDeleteUser();
  const setUserActive = useSetUserActive();

  const params: UserListParams = {
    page: search.page,
    limit: search.limit,
    search: search.search,
    isActive: search.status ? search.status === 'active' : undefined,
    roleId: search.roleId,
    storeId: search.storeId,
    sortBy: search.sortBy,
    sortOrder: search.sortOrder,
  };

  const usersQuery = useUsers(params);
  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;
  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages ?? 0;
  const from = total === 0 ? 0 : (search.page - 1) * search.limit + 1;
  const to = Math.min(search.page * search.limit, total);
  const hasFilters = Boolean(search.search || search.status || search.roleId || search.storeId);

  const updateSearch = (updates: Partial<UsersSearch>) => {
    const nextSearch: UsersSearch = {
      page: updates.page ?? search.page,
      limit: updates.limit ?? search.limit,
      search: updates.search !== undefined ? updates.search : search.search,
      status: updates.status !== undefined ? updates.status : search.status,
      roleId: updates.roleId !== undefined ? updates.roleId : search.roleId,
      storeId: updates.storeId !== undefined ? updates.storeId : search.storeId,
      sortBy: updates.sortBy ?? search.sortBy,
      sortOrder: updates.sortOrder ?? search.sortOrder,
    };

    void navigate({
      to: '/dashboard/users',
      search: nextSearch,
      replace: true,
    });
  };

  useEffect(() => {
    const nextSearch = debouncedSearch.trim();

    if (nextSearch === (search.search ?? '')) {
      return;
    }

    void navigate({
      to: '/dashboard/users',
      search: {
        page: 1,
        limit: search.limit,
        search: nextSearch || undefined,
        status: search.status,
        roleId: search.roleId,
        storeId: search.storeId,
        sortBy: search.sortBy,
        sortOrder: search.sortOrder,
      },
      replace: true,
    });
  }, [
    debouncedSearch,
    navigate,
    search.limit,
    search.roleId,
    search.search,
    search.sortBy,
    search.sortOrder,
    search.status,
    search.storeId,
  ]);

  const clearFilters = () => {
    setSearchInput('');
    void navigate({
      to: '/dashboard/users',
      search: {
        page: 1,
        limit: search.limit,
        sortBy: search.sortBy,
        sortOrder: search.sortOrder,
      },
      replace: true,
    });
  };

  const handleSort = (field: UserSortField) => {
    const nextOrder = search.sortBy === field && search.sortOrder === 'asc' ? 'desc' : 'asc';

    updateSearch({ sortBy: field, sortOrder: nextOrder, page: 1 });
  };

  const openCreateDialog = () => {
    setEditingUser(undefined);
    setFormOpen(true);
  };

  const openEditDialog = (user: User) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      toast.success('User deleted', { description: `${deleteTarget.name} was removed.` });
      setDeleteTarget(null);

      if (users.length === 1 && search.page > 1) {
        updateSearch({ page: search.page - 1 });
      }
    } catch (error) {
      toast.error('Could not delete user', {
        description: getApiErrorMessage(error, 'Please try again.'),
      });
    }
  };

  const handleSetActive = async () => {
    if (!statusTarget) {
      return;
    }

    try {
      await setUserActive.mutateAsync({
        userId: statusTarget.user.id,
        isActive: statusTarget.isActive,
      });
      toast.success(statusTarget.isActive ? 'User activated' : 'User deactivated', {
        description: statusTarget.isActive
          ? `${statusTarget.user.name} can sign in again.`
          : `${statusTarget.user.name} has been signed out.`,
      });
      setStatusTarget(null);
    } catch (error) {
      toast.error(statusTarget.isActive ? 'Could not activate user' : 'Could not deactivate user', {
        description: getApiErrorMessage(error, 'Please try again.'),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage staff accounts, roles and access to your stores."
        actions={
          canCreate ? (
            <Button onClick={openCreateDialog}>
              <Plus />
              Add user
            </Button>
          ) : undefined
        }
      />

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email or username…"
              className="pl-9"
              aria-label="Search users"
            />
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Select
              value={search.status ?? 'all'}
              onValueChange={(value) =>
                updateSearch({
                  status: value === 'all' ? undefined : (value as 'active' | 'inactive'),
                  page: 1,
                })
              }
            >
              <SelectTrigger className="w-[150px]" aria-label="Filter by status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={search.roleId ?? 'all'}
              onValueChange={(value) =>
                updateSearch({ roleId: value === 'all' ? undefined : value, page: 1 })
              }
            >
              <SelectTrigger className="w-[170px]" aria-label="Filter by role">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {rolesQuery.data?.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {canViewStores ? (
              <Select
                value={search.storeId ?? 'all'}
                onValueChange={(value) =>
                  updateSearch({ storeId: value === 'all' ? undefined : value, page: 1 })
                }
              >
                <SelectTrigger className="w-[160px]" aria-label="Filter by store">
                  <SelectValue placeholder="Store" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All stores</SelectItem>
                  {storesQuery.data?.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}

            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X />
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        {usersQuery.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={5} />
          </div>
        ) : usersQuery.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load users"
              message={getApiErrorMessage(usersQuery.error, 'Please try again.')}
              onRetry={() => void usersQuery.refetch()}
            />
          </div>
        ) : users.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={hasFilters ? UserRound : UsersIcon}
              title={hasFilters ? 'No users match your filters' : 'No users yet'}
              description={
                hasFilters
                  ? 'Try adjusting the search or filters to find who you are looking for.'
                  : 'Create your first staff account to get started.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : canCreate ? (
                  <Button onClick={openCreateDialog}>
                    <Plus />
                    Add user
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className={cn('border-t transition-opacity', usersQuery.isFetching && 'opacity-60')}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortHeader
                      label="User"
                      field="name"
                      currentField={search.sortBy}
                      order={search.sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">
                    <SortHeader
                      label="Last login"
                      field="lastLoginAt"
                      currentField={search.sortBy}
                      order={search.sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    <SortHeader
                      label="Joined"
                      field="createdAt"
                      currentField={search.sortBy}
                      order={search.sortOrder}
                      onSort={handleSort}
                    />
                  </TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar name={user.name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{user.name}</p>
                          <p className="text-muted-foreground truncate text-xs">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <UserRoleBadges roles={user.roles} limit={2} />
                    </TableCell>
                    <TableCell>
                      <UserStatusBadge isActive={user.isActive} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span title={formatDate(user.lastLoginAt, 'Never')}>
                        {formatRelative(user.lastLoginAt, 'Never')}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {formatDate(user.createdAt)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Open actions for ${user.name}`}
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem asChild>
                            <Link to="/dashboard/users/$userId" params={{ userId: user.id }}>
                              <UserRound />
                              View details
                            </Link>
                          </DropdownMenuItem>
                          {canUpdate ? (
                            <DropdownMenuItem onClick={() => openEditDialog(user)}>
                              <Pencil />
                              Edit user
                            </DropdownMenuItem>
                          ) : null}
                          {canUpdate ? (
                            <DropdownMenuItem
                              disabled={currentUser?.id === user.id && user.isActive}
                              onClick={() => setStatusTarget({ user, isActive: !user.isActive })}
                            >
                              {user.isActive ? <UserX /> : <UserCheck />}
                              {user.isActive ? 'Deactivate user' : 'Activate user'}
                            </DropdownMenuItem>
                          ) : null}
                          {canUpdate ? (
                            <DropdownMenuItem onClick={() => setResetTarget(user)}>
                              <KeyRound />
                              Reset password
                            </DropdownMenuItem>
                          ) : null}
                          {canUpdate || canDelete ? <DropdownMenuSeparator /> : null}
                          {canDelete ? (
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={currentUser?.id === user.id}
                              onClick={() => setDeleteTarget(user)}
                            >
                              <Trash2 />
                              Delete user
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {meta ? (
          <div className="flex flex-col gap-3 border-t p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">
              Showing {from}–{to} of {total} {total === 1 ? 'user' : 'users'}
            </p>
            <div className="flex items-center gap-2">
              <Select
                value={String(search.limit)}
                onValueChange={(value) => updateSearch({ limit: Number(value), page: 1 })}
              >
                <SelectTrigger size="sm" className="w-[110px]" aria-label="Rows per page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {option} / page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-muted-foreground text-xs whitespace-nowrap">
                Page {search.page} of {Math.max(totalPages, 1)}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Previous page"
                disabled={search.page <= 1}
                onClick={() => updateSearch({ page: search.page - 1 })}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Next page"
                disabled={totalPages === 0 || search.page >= totalPages}
                onClick={() => updateSearch({ page: search.page + 1 })}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <UserFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setEditingUser(undefined);
          }
        }}
        user={editingUser}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteUser.isPending) {
            setDeleteTarget(null);
          }
        }}
        title="Delete user"
        description={
          <>
            This permanently deletes <strong>{deleteTarget?.name}</strong> and revokes their access.
            This action cannot be undone.
          </>
        }
        confirmLabel="Delete user"
        onConfirm={() => void handleDelete()}
        isPending={deleteUser.isPending}
        destructive
      />

      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open && !setUserActive.isPending) {
            setStatusTarget(null);
          }
        }}
        title={statusTarget?.isActive ? 'Activate user' : 'Deactivate user'}
        description={
          statusTarget?.isActive ? (
            <>
              <strong>{statusTarget.user.name}</strong> will be able to sign in again.
            </>
          ) : (
            <>
              <strong>{statusTarget?.user.name}</strong> will be signed out immediately and cannot
              sign in until reactivated.
            </>
          )
        }
        confirmLabel={statusTarget?.isActive ? 'Activate user' : 'Deactivate user'}
        onConfirm={() => void handleSetActive()}
        isPending={setUserActive.isPending}
        destructive={!statusTarget?.isActive}
      />

      <ResetPasswordDialog
        open={resetTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
          }
        }}
        user={resetTarget}
      />
    </div>
  );
}
