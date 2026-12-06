import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Eye, History, Search } from 'lucide-react';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ListPagination } from '@/components/shared/list-pagination';
import { TableSkeleton } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useStores } from '@/features/users/hooks/use-users';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { createResourceApi } from '@/lib/resource-api';
import { formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type AuditLog = Required<Schema<'AuditLog'>> & {
  user?: { id: string; name: string; username: string } | null;
  store?: { id: string; name: string; code: string } | null;
};

const api = createResourceApi<AuditLog>('/audit-logs');

const MODULES = [
  'auth',
  'users',
  'roles',
  'permissions',
  'stores',
  'settings',
  'customers',
  'suppliers',
  'categories',
  'brands',
  'units',
  'products',
  'taxes',
  'discounts',
  'warehouses',
  'inventory',
  'purchase_orders',
  'goods_receipts',
  'stock_adjustments',
  'stock_counts',
  'stock_transfers',
  'registers',
  'shifts',
  'sales',
  'held_sales',
  'payments',
  'receipts',
  'refunds',
  'cash_transactions',
  'expenses',
].map((module) => ({ label: module, value: module }));

export function AuditLogsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [storeId, setStoreId] = useState('');
  const [detail, setDetail] = useState<AuditLog | null>(null);
  const debouncedAction = useDebouncedValue(action, 350);
  const storesQuery = useStores();
  const canView = user?.permissions.includes('audit.view') ?? false;

  const storeOptions = useMemo(
    () =>
      (storesQuery.data ?? []).map((store) => ({
        label: store.name,
        value: store.id,
      })),
    [storesQuery.data],
  );

  const query = useQuery({
    queryKey: ['audit-logs', page, limit, module, debouncedAction, from, to, storeId],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          module: module || undefined,
          action: debouncedAction.trim() || undefined,
          createdFrom: from || undefined,
          createdTo: to || undefined,
          storeId: storeId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const logs = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit logs"
        description="Read-only history of actions performed across the business."
      />

      <Card className="gap-0 py-0">
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[1fr_180px_170px_150px_150px_160px]">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={action}
              onChange={(event) => {
                setAction(event.target.value);
                setPage(1);
              }}
              placeholder="Filter by action…"
              className="pl-9"
              aria-label="Filter by action"
            />
          </div>
          <Select
            value={module || 'all'}
            onValueChange={(value) => {
              setModule(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by module">
              <SelectValue placeholder="Module" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modules</SelectItem>
              {MODULES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={storeId || 'all'}
            onValueChange={(value) => {
              setStoreId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by store">
              <SelectValue placeholder="Store" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stores</SelectItem>
              {storeOptions.map((store) => (
                <SelectItem key={store.value} value={store.value}>
                  {store.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            aria-label="From date"
          />
          <Input
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            aria-label="To date"
          />
          <Button
            variant="outline"
            onClick={() => {
              setModule('');
              setAction('');
              setFrom('');
              setTo('');
              setStoreId('');
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load audit logs"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : logs.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={History}
              title="No audit logs found"
              description="Actions will appear here as the team uses the system."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Record</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </TableCell>
                    <TableCell>{log.user?.name ?? 'System'}</TableCell>
                    <TableCell>
                      <StatusBadge status={log.action.toUpperCase()} />
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.module}</TableCell>
                    <TableCell className="max-w-[220px] truncate font-mono text-xs">
                      {log.entityType ?? '—'}
                      {log.entityId ? ` · ${log.entityId}` : ''}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.ipAddress || '—'}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View audit details"
                        onClick={() => setDetail(log)}
                      >
                        <Eye />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {query.data?.meta ? (
          <ListPagination
            meta={query.data.meta}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        ) : null}
      </Card>

      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Audit entry</DialogTitle>
            <DialogDescription>
              {detail ? `${detail.action} · ${detail.module}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-muted-foreground text-xs">User</p>
                  <p>{detail.user?.name ?? 'System'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Store</p>
                  <p>{detail.store?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Entity</p>
                  <p className="font-mono text-xs">
                    {detail.entityType ?? '—'} {detail.entityId ?? ''}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Date</p>
                  <p>{formatDateTime(detail.createdAt)}</p>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Details</p>
                <pre className="bg-muted mt-1 max-h-64 overflow-auto rounded-md p-3 text-xs">
                  {JSON.stringify(detail.details ?? {}, null, 2)}
                </pre>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
