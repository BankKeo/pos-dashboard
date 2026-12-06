import { useMemo, useState, type ReactNode } from 'react';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
} from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { Spinner, TableSkeleton } from '@/components/shared/loading';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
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
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { applyApiFieldErrors, getApiErrorMessage } from '@/lib/api-error';
import { PAGE_SIZE_OPTIONS } from '@/lib/constants';
import type { ResourceListParams } from '@/lib/resource-api';
import { cn } from '@/lib/utils';
import type { PaginatedResponse } from '@/types/api';

export interface ResourceOption {
  label: string;
  value: string;
}

export interface ResourceColumn<T> {
  header: string;
  className?: string;
  render: (item: T) => ReactNode;
}

export interface ResourceDetailField<T> {
  label: string;
  render: (item: T) => ReactNode;
}

export interface ResourceFilter {
  key: string;
  label: string;
  options?: ResourceOption[];
  allLabel?: string;
  kind?: 'select' | 'date';
}

export type ResourceFieldKind =
  'text' | 'email' | 'tel' | 'number' | 'textarea' | 'select' | 'switch' | 'date' | 'datetime';

export interface ResourceFormField<TForm extends FieldValues> {
  name: Path<TForm>;
  label: string;
  kind: ResourceFieldKind;
  placeholder?: string;
  description?: string;
  options?: ResourceOption[];
  emptyLabel?: string;
  span?: 1 | 2;
  step?: string;
}

export interface ResourceFormConfig<T, TForm extends FieldValues> {
  schema: z.ZodType<TForm, TForm>;
  defaultValues: (item?: T) => TForm;
  fields: ResourceFormField<TForm>[];
  toInput: (values: TForm, mode: 'create' | 'update') => unknown;
}

export interface ResourcePageConfig<T, TForm extends FieldValues> {
  key: string;
  entityName: string;
  title: string;
  description: string;
  viewPermission: string;
  createPermission?: string;
  updatePermission?: string;
  deletePermission?: string;
  list: (params: ResourceListParams, signal?: AbortSignal) => Promise<PaginatedResponse<T>>;
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  isActive?: (item: T) => boolean;
  create?: (input: unknown) => Promise<T>;
  update?: (id: string, input: unknown) => Promise<T>;
  remove?: (id: string) => Promise<void>;
  setActive?: (id: string, isActive: boolean) => Promise<T>;
  columns: ResourceColumn<T>[];
  detailFields: ResourceDetailField<T>[];
  extraActions?: (item: T) => ReactNode;
  filters?: ResourceFilter[];
  defaultSortBy?: string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  form?: ResourceFormConfig<T, TForm>;
}

interface EntityFormProps<T, TForm extends FieldValues> {
  formConfig: ResourceFormConfig<T, TForm>;
  item?: T;
  mode: 'create' | 'update';
  onSave: (values: TForm) => Promise<void>;
  onCancel: () => void;
}

function EntityForm<T, TForm extends FieldValues>({
  formConfig,
  item,
  mode,
  onSave,
  onCancel,
}: EntityFormProps<T, TForm>) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<TForm>({
    resolver: zodResolver(formConfig.schema) as Resolver<TForm>,
    defaultValues: formConfig.defaultValues(item) as DefaultValues<TForm>,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      await onSave(values);
    } catch (error) {
      if (!applyApiFieldErrors<TForm>(error, form.setError)) {
        setFormError(getApiErrorMessage(error, 'Unable to save this record.'));
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {formConfig.fields.map((fieldConfig) => (
            <FormField
              key={String(fieldConfig.name)}
              control={form.control}
              name={fieldConfig.name}
              render={({ field }) => {
                const spanClass = fieldConfig.span === 2 ? 'sm:col-span-2' : undefined;

                if (fieldConfig.kind === 'switch') {
                  return (
                    <FormItem
                      className={cn(
                        'flex flex-row items-center justify-between gap-4 rounded-lg border p-4',
                        spanClass,
                      )}
                    >
                      <div className="space-y-0.5">
                        <FormLabel>{fieldConfig.label}</FormLabel>
                        {fieldConfig.description ? (
                          <FormDescription>{fieldConfig.description}</FormDescription>
                        ) : null}
                      </div>
                      <FormControl>
                        <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }

                return (
                  <FormItem className={spanClass}>
                    <FormLabel>{fieldConfig.label}</FormLabel>
                    <FormControl>
                      {fieldConfig.kind === 'select' ? (
                        <Select
                          value={
                            field.value === undefined || field.value === null || field.value === ''
                              ? '__empty'
                              : String(field.value)
                          }
                          onValueChange={(value) =>
                            field.onChange(value === '__empty' ? '' : value)
                          }
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder={fieldConfig.placeholder ?? 'Select'} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {fieldConfig.emptyLabel ? (
                              <SelectItem value="__empty">{fieldConfig.emptyLabel}</SelectItem>
                            ) : null}
                            {fieldConfig.options?.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : fieldConfig.kind === 'textarea' ? (
                        <Textarea
                          placeholder={fieldConfig.placeholder}
                          {...field}
                          value={String(field.value ?? '')}
                        />
                      ) : (
                        <Input
                          type={
                            fieldConfig.kind === 'date'
                              ? 'date'
                              : fieldConfig.kind === 'datetime'
                                ? 'datetime-local'
                                : fieldConfig.kind
                          }
                          step={fieldConfig.step}
                          placeholder={fieldConfig.placeholder}
                          {...field}
                          value={String(field.value ?? '')}
                        />
                      )}
                    </FormControl>
                    {fieldConfig.description ? (
                      <FormDescription>{fieldConfig.description}</FormDescription>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
          ))}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={form.formState.isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            {mode === 'create' ? 'Create' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function ResourcePage<T, TForm extends FieldValues>({
  config,
}: {
  config: ResourcePageConfig<T, TForm>;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const permissions = user?.permissions ?? [];
  const can = (permission?: string) => !permission || permissions.includes(permission);
  const canView = can(config.viewPermission);
  const canCreate = can(config.createPermission) && Boolean(config.create && config.form);
  const canUpdate = can(config.updatePermission) && Boolean(config.update && config.form);
  const canDelete = can(config.deletePermission) && Boolean(config.remove);
  const canToggle = can(config.updatePermission) && Boolean(config.setActive && config.isActive);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>(() =>
    Object.fromEntries((config.filters ?? []).map((filter) => [filter.key, ''])),
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<T | undefined>(undefined);
  const [detailTarget, setDetailTarget] = useState<T | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [statusTarget, setStatusTarget] = useState<T | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);

  const params = useMemo<ResourceListParams>(() => {
    const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

    return {
      page,
      limit,
      search: debouncedSearch.trim() || undefined,
      sortBy: config.defaultSortBy ?? 'createdAt',
      sortOrder: 'desc',
      ...activeFilters,
    };
  }, [page, limit, debouncedSearch, filters, config.defaultSortBy]);

  const listQuery = useQuery({
    queryKey: [config.key, 'list', params],
    queryFn: ({ signal }) => config.list(params, signal),
    placeholderData: keepPreviousData,
    enabled: canView,
  });

  const saveMutation = useMutation({
    mutationFn: async (values: TForm) => {
      const input = config.form?.toInput(values, editing ? 'update' : 'create');

      if (editing) {
        return config.update!(config.getId(editing), input);
      }

      return config.create!(input);
    },
    onSuccess: async () => {
      const wasEditing = Boolean(editing);
      await queryClient.invalidateQueries({ queryKey: [config.key] });
      setFormOpen(false);
      setEditing(undefined);
      toast.success(wasEditing ? `${config.entityName} updated` : `${config.entityName} created`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (item: T) => config.remove!(config.getId(item)),
    onSuccess: async (_result, item) => {
      await queryClient.invalidateQueries({ queryKey: [config.key] });
      setDeleteTarget(null);
      toast.success(`${config.entityName} deleted`, {
        description: `${config.getLabel(item)} was removed.`,
      });
    },
    onError: (error) => {
      toast.error(`Could not delete ${config.entityName.toLowerCase()}`, {
        description: getApiErrorMessage(error),
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ item, isActive }: { item: T; isActive: boolean }) =>
      config.setActive!(config.getId(item), isActive),
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: [config.key] });
      setStatusTarget(null);
      toast.success(`${config.entityName} ${variables.isActive ? 'activated' : 'deactivated'}`);
    },
    onError: (error) => {
      toast.error(`Could not update ${config.entityName.toLowerCase()}`, {
        description: getApiErrorMessage(error),
      });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const items = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages ?? 0;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const hasFilters = Boolean(debouncedSearch || Object.values(filters).some(Boolean));
  const detailFields = detailTarget ? config.detailFields : [];

  const openCreateDialog = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const openEditDialog = (item: T) => {
    setEditing(item);
    setFormOpen(true);
  };

  const clearFilters = () => {
    setSearch('');
    setFilters(Object.fromEntries((config.filters ?? []).map((filter) => [filter.key, ''])));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          canCreate ? (
            <Button onClick={openCreateDialog}>
              <Plus />
              Add {config.entityName.toLowerCase()}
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
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={config.searchPlaceholder ?? `Search ${config.title.toLowerCase()}…`}
              className="pl-9"
              aria-label={`Search ${config.title.toLowerCase()}`}
            />
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2">
            {config.filters?.map((filter) =>
              filter.kind === 'date' ? (
                <div key={filter.key} className="flex items-center gap-1.5">
                  <span className="text-muted-foreground text-xs">{filter.label}</span>
                  <Input
                    type="date"
                    value={filters[filter.key] ?? ''}
                    onChange={(event) => {
                      setFilters((current) => ({
                        ...current,
                        [filter.key]: event.target.value,
                      }));
                      setPage(1);
                    }}
                    className="h-9 w-[145px]"
                    aria-label={filter.label}
                  />
                </div>
              ) : (
                <Select
                  key={filter.key}
                  value={filters[filter.key] || 'all'}
                  onValueChange={(value) => {
                    setFilters((current) => ({
                      ...current,
                      [filter.key]: value === 'all' ? '' : value,
                    }));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[160px]" aria-label={`Filter by ${filter.label}`}>
                    <SelectValue placeholder={filter.label} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{filter.allLabel ?? `All ${filter.label}`}</SelectItem>
                    {filter.options?.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ),
            )}

            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X />
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        {listQuery.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={Math.min(config.columns.length + 1, 6)} />
          </div>
        ) : listQuery.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title={`Could not load ${config.title.toLowerCase()}`}
              message={getApiErrorMessage(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              title={
                hasFilters
                  ? 'No matching records'
                  : (config.emptyTitle ?? `No ${config.title.toLowerCase()} yet`)
              }
              description={
                hasFilters
                  ? 'Adjust your search or filters to find what you need.'
                  : 'Create the first record to get started.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : canCreate ? (
                  <Button onClick={openCreateDialog}>
                    <Plus />
                    Add {config.entityName.toLowerCase()}
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="border-t transition-opacity">
            <Table>
              <TableHeader>
                <TableRow>
                  {config.columns.map((column) => (
                    <TableHead key={column.header} className={column.className}>
                      {column.header}
                    </TableHead>
                  ))}
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const label = config.getLabel(item);
                  const showActions = true;

                  return (
                    <TableRow key={config.getId(item)}>
                      {config.columns.map((column) => (
                        <TableCell key={column.header} className={column.className}>
                          {column.render(item)}
                        </TableCell>
                      ))}
                      <TableCell>
                        {showActions ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Open actions for ${label}`}
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => setDetailTarget(item)}>
                                <Eye />
                                View details
                              </DropdownMenuItem>
                              {config.extraActions ? config.extraActions(item) : null}
                              {canUpdate ? (
                                <DropdownMenuItem onClick={() => openEditDialog(item)}>
                                  <Pencil />
                                  Edit
                                </DropdownMenuItem>
                              ) : null}
                              {canToggle ? (
                                <DropdownMenuItem onClick={() => setStatusTarget(item)}>
                                  {config.isActive!(item) ? 'Deactivate' : 'Activate'}
                                </DropdownMenuItem>
                              ) : null}
                              {canUpdate || canDelete ? <DropdownMenuSeparator /> : null}
                              {canDelete ? (
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeleteTarget(item)}
                                >
                                  <Trash2 />
                                  Delete
                                </DropdownMenuItem>
                              ) : null}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {meta ? (
          <div className="flex flex-col gap-3 border-t p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">
              Showing {from}–{to} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Select
                value={String(limit)}
                onValueChange={(value) => {
                  setLimit(Number(value));
                  setPage(1);
                }}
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
                Page {page} of {Math.max(totalPages, 1)}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Next page"
                disabled={totalPages === 0 || page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saveMutation.isPending) {
            setFormOpen(open);
            if (!open) {
              setEditing(undefined);
            }
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Edit ${config.entityName.toLowerCase()}`
                : `Create ${config.entityName.toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>{config.description}</DialogDescription>
          </DialogHeader>
          {formOpen && config.form ? (
            <EntityForm<T, TForm>
              key={editing ? config.getId(editing) : 'new'}
              formConfig={config.form}
              item={editing}
              mode={editing ? 'update' : 'create'}
              onSave={async (values) => {
                await saveMutation.mutateAsync(values);
              }}
              onCancel={() => setFormOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetailTarget(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {detailTarget ? config.getLabel(detailTarget) : config.entityName}
            </DialogTitle>
            <DialogDescription>Record details</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-4 sm:grid-cols-2">
            {detailTarget
              ? detailFields.map((field) => (
                  <div key={field.label} className="space-y-1">
                    <dt className="text-muted-foreground text-xs">{field.label}</dt>
                    <dd className="text-sm">{field.render(detailTarget)}</dd>
                  </div>
                ))
              : null}
          </dl>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeleteTarget(null);
          }
        }}
        title={`Delete ${config.entityName.toLowerCase()}`}
        description={
          <>
            This permanently deletes{' '}
            <strong>{deleteTarget ? config.getLabel(deleteTarget) : ''}</strong>. This action cannot
            be undone.
          </>
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget);
          }
        }}
        isPending={deleteMutation.isPending}
        destructive
      />

      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open && !statusMutation.isPending) {
            setStatusTarget(null);
          }
        }}
        title={
          statusTarget && config.isActive!(statusTarget)
            ? `Deactivate ${config.entityName.toLowerCase()}`
            : `Activate ${config.entityName.toLowerCase()}`
        }
        description={
          statusTarget && config.isActive!(statusTarget)
            ? 'This record will be marked inactive and will no longer be available for selection.'
            : 'This record will be marked active and available again.'
        }
        confirmLabel={statusTarget && config.isActive!(statusTarget) ? 'Deactivate' : 'Activate'}
        onConfirm={() => {
          if (statusTarget) {
            statusMutation.mutate({
              item: statusTarget,
              isActive: !config.isActive!(statusTarget),
            });
          }
        }}
        isPending={statusMutation.isPending}
        destructive={Boolean(statusTarget && config.isActive!(statusTarget))}
      />
    </div>
  );
}
