import { useMemo, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';

import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { Spinner } from '@/components/shared/loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { codeField, optionalText, requiredText } from '@/lib/form-schemas';
import { api } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Permission = Required<Schema<'Permission'>>;
type Role = Required<Schema<'Role'>> & { _count?: { users: number } };

const schema = z.object({
  name: requiredText(100, 'Role name'),
  code: codeField,
  description: optionalText(500, 'Description'),
});

type FormValues = z.infer<typeof schema>;

const rolesApi = createResourceApi<Role>('/roles');
const permissionsApi = createResourceApi<Permission>('/permissions');

function PermissionDialog({
  role,
  open,
  onOpenChange,
}: {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    role ? role.permissions.flatMap((permission) => (permission.id ? [permission.id] : [])) : [],
  );

  const permissionsQuery = useQuery({
    queryKey: ['permissions', 'options'],
    queryFn: ({ signal }) =>
      permissionsApi.list({ page: 1, limit: 100, sortBy: 'module', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
    enabled: open,
  });

  const updatePermissions = useMutation({
    mutationFn: async () => {
      if (!role) {
        throw new Error('No role selected');
      }

      await api.put(`/roles/${role.id}/permissions`, { permissionIds: selectedIds });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Role permissions updated');
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Could not update permissions', {
        description: getApiErrorMessage(error),
      });
    },
  });

  const grouped = useMemo(() => {
    const searchValue = search.trim().toLowerCase();
    const permissions = (permissionsQuery.data?.data ?? []).filter(
      (permission) =>
        !searchValue ||
        [permission.name, permission.code, permission.module]
          .join(' ')
          .toLowerCase()
          .includes(searchValue),
    );
    const groups = new Map<string, Permission[]>();

    for (const permission of permissions) {
      const modulePermissions = groups.get(permission.module) ?? [];
      modulePermissions.push(permission);
      groups.set(permission.module, modulePermissions);
    }

    return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right));
  }, [permissionsQuery.data, search]);

  const togglePermission = (permissionId: string, checked: boolean) => {
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, permissionId])]
        : current.filter((id) => id !== permissionId),
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-hidden sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Manage permissions</DialogTitle>
          <DialogDescription>
            Choose the permissions granted to {role?.name ?? 'this role'}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search permissions…"
            aria-label="Search permissions"
            className="max-w-sm"
          />
          <Badge variant="secondary">{selectedIds.length} selected</Badge>
        </div>

        <div className="max-h-[55vh] space-y-5 overflow-y-auto pr-1">
          {permissionsQuery.isPending ? (
            <div className="flex items-center justify-center py-10">
              <Spinner className="size-6" />
            </div>
          ) : permissionsQuery.isError ? (
            <p className="text-destructive text-sm">
              {getApiErrorMessage(permissionsQuery.error, 'Could not load permissions.')}
            </p>
          ) : grouped.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              No permissions match your search.
            </p>
          ) : (
            grouped.map(([module, permissions]) => (
              <div key={module} className="space-y-2">
                <p className="text-muted-foreground font-mono text-xs font-medium tracking-wider uppercase">
                  {module}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {permissions.map((permission) => {
                    const checked = selectedIds.includes(permission.id);

                    return (
                      <label
                        key={permission.id}
                        className="hover:bg-muted/50 flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 text-sm transition-colors"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) => togglePermission(permission.id, next === true)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">{permission.name}</span>
                          <span className="text-muted-foreground block font-mono text-[10px]">
                            {permission.code}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => updatePermissions.mutate()}
            disabled={updatePermissions.isPending || !role}
          >
            {updatePermissions.isPending ? <Loader2 className="animate-spin" /> : null}
            Save permissions
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RolesPage() {
  const { user } = useAuth();
  const [permissionTarget, setPermissionTarget] = useState<Role | null>(null);
  const canManage = user?.permissions.includes('roles.manage') ?? false;

  const config = useMemo<ResourcePageConfig<Role, FormValues>>(
    () => ({
      key: 'roles',
      entityName: 'Role',
      title: 'Roles',
      description: 'Manage roles and the permissions granted to each role.',
      viewPermission: 'roles.view',
      createPermission: 'roles.manage',
      updatePermission: 'roles.manage',
      deletePermission: 'roles.manage',
      list: rolesApi.list,
      getId: (item) => item.id,
      getLabel: (item) => item.name,
      create: rolesApi.create,
      update: rolesApi.update,
      remove: rolesApi.remove,
      extraActions: canManage
        ? (role) => (
            <DropdownMenuItem onClick={() => setPermissionTarget(role)}>
              <KeyRound />
              Manage permissions
            </DropdownMenuItem>
          )
        : undefined,
      filters: [
        {
          key: 'isSystem',
          label: 'role type',
          allLabel: 'All roles',
          options: [
            { label: 'System', value: 'true' },
            { label: 'Custom', value: 'false' },
          ],
        },
      ],
      columns: [
        {
          header: 'Role',
          render: (role) => (
            <div>
              <p className="font-medium">{role.name}</p>
              <p className="text-muted-foreground font-mono text-xs">{role.code}</p>
            </div>
          ),
        },
        {
          header: 'Users',
          render: (role) => role._count?.users ?? 0,
        },
        {
          header: 'Permissions',
          render: (role) => role.permissions.length,
        },
        {
          header: 'Type',
          render: (role) => (
            <Badge variant={role.isSystem ? 'secondary' : 'outline'}>
              {role.isSystem ? 'System' : 'Custom'}
            </Badge>
          ),
        },
        { header: 'Created', render: (role) => formatDate(role.createdAt) },
      ],
      detailFields: [
        { label: 'Name', render: (role) => role.name },
        { label: 'Code', render: (role) => role.code },
        { label: 'Type', render: (role) => (role.isSystem ? 'System' : 'Custom') },
        { label: 'Users', render: (role) => role._count?.users ?? 0 },
        { label: 'Permissions', render: (role) => role.permissions.length },
        { label: 'Description', render: (role) => role.description || '—' },
      ],
      form: {
        schema,
        fields: [
          { name: 'name', label: 'Name', kind: 'text', placeholder: 'Shift Supervisor' },
          { name: 'code', label: 'Code', kind: 'text', placeholder: 'SHIFT_SUPERVISOR' },
          { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
        ],
        defaultValues: (role) => ({
          name: role?.name ?? '',
          code: role?.code ?? '',
          description: role?.description ?? '',
        }),
        toInput: (values) => ({
          name: values.name,
          code: values.code,
          description: values.description || undefined,
        }),
      },
    }),
    [canManage],
  );

  return (
    <>
      <ResourcePage config={config} />
      {permissionTarget ? (
        <PermissionDialog
          key={permissionTarget.id}
          role={permissionTarget}
          open={permissionTarget !== null}
          onOpenChange={(open) => {
            if (!open) {
              setPermissionTarget(null);
            }
          }}
        />
      ) : null}
    </>
  );
}
