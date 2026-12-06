import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardCheck, Eye, Loader2, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useWarehouseOptions } from '@/hooks/use-resource-options';
import { getApiErrorMessage } from '@/lib/api-error';
import { api as http } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatDateTime, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type StockCount = Required<Schema<'StockCount'>>;
type StockCountItem = {
  id?: string;
  productId: string;
  systemQuantity?: string;
  countedQuantity?: string | null;
  difference?: string | null;
  product?: { id: string; name: string; sku: string };
};
type StockCountWithItems = Omit<StockCount, 'items'> & { items: StockCountItem[] };

const countsApi = createResourceApi<StockCountWithItems>('/stock-counts');

export function StockCountsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StockCountWithItems | null>(null);
  const [detail, setDetail] = useState<StockCountWithItems | null>(null);
  const [createWarehouseId, setCreateWarehouseId] = useState('');
  const [createDate, setCreateDate] = useState(new Date().toISOString().slice(0, 10));
  const [createNote, setCreateNote] = useState('');
  const [editItems, setEditItems] = useState<StockCountItem[]>([]);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const canView = user?.permissions.includes('stock_counts.view') ?? false;
  const canCount = user?.permissions.includes('inventory.count') ?? false;
  const canApprove = user?.permissions.includes('inventory.approve') ?? false;
  const warehouses = useWarehouseOptions(selectedStoreId, canView);

  const query = useQuery({
    queryKey: ['stock-counts', page, limit, debouncedSearch, status, warehouseId],
    queryFn: ({ signal }) =>
      countsApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          warehouseId: warehouseId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!createWarehouseId) throw new Error('Warehouse is required');
      await countsApi.create({
        warehouseId: createWarehouseId,
        countDate: createDate,
        note: createNote || undefined,
        status: 'IN_PROGRESS',
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stock-counts'] });
      toast.success('Stock count created with current stock lines');
      setCreateOpen(false);
      setCreateNote('');
    },
    onError: (error) => {
      toast.error('Could not create stock count', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editTarget) return;
      await countsApi.update(editTarget.id, {
        items: editItems.map((item) => ({
          productId: item.productId,
          countedQuantity: item.countedQuantity || null,
        })),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stock-counts'] });
      toast.success('Stock count updated');
      setEditTarget(null);
    },
    onError: (error) => {
      toast.error('Could not update stock count', { description: getApiErrorMessage(error) });
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'cancel' }) => {
      await http.post(`/stock-counts/${id}/${action}`);
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['stock-counts'] });
      toast.success(
        variables.action === 'approve' ? 'Stock count completed' : 'Stock count cancelled',
      );
    },
    onError: (error) => {
      toast.error('Could not update stock count', { description: getApiErrorMessage(error) });
    },
  });

  const openEdit = (count: StockCountWithItems) => {
    setEditItems(
      count.items.map((item) => ({
        ...item,
        countedQuantity: item.countedQuantity ?? '',
      })),
    );
    setEditTarget(count);
  };

  if (!canView) {
    return <UnauthorizedState />;
  }

  const counts = query.data?.data ?? [];
  const canEditStatus = editTarget?.status === 'DRAFT' || editTarget?.status === 'IN_PROGRESS';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock counts"
        description="Count physical stock and reconcile differences."
        actions={
          canCount ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              New count
            </Button>
          ) : undefined
        }
      />

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 p-4 lg:flex-row">
          <div className="relative w-full lg:max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search counts…"
              className="pl-9"
              aria-label="Search stock counts"
            />
          </div>
          <Select
            value={warehouseId || 'all'}
            onValueChange={(value) => {
              setWarehouseId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[190px]" aria-label="Filter by warehouse">
              <SelectValue placeholder="Warehouse" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All warehouses</SelectItem>
              {warehouses.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status || 'all'}
            onValueChange={(value) => {
              setStatus(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[170px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="IN_PROGRESS">In progress</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={5} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load stock counts"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : counts.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={ClipboardCheck}
              title="No stock counts"
              description="Start a count to snapshot current stock and enter counted quantities."
              action={
                canCount ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus />
                    New count
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {counts.map((count) => (
                  <TableRow key={count.id}>
                    <TableCell className="font-mono text-xs">{count.countNumber}</TableCell>
                    <TableCell>{count.warehouse.name}</TableCell>
                    <TableCell>
                      <StatusBadge status={count.status} />
                    </TableCell>
                    <TableCell className="text-right">{count.items.length}</TableCell>
                    <TableCell>{formatDateTime(count.countDate)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${count.countNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem onClick={() => setDetail(count)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {['DRAFT', 'IN_PROGRESS'].includes(count.status) && canCount ? (
                            <DropdownMenuItem onClick={() => openEdit(count)}>
                              <ClipboardCheck />
                              Enter counts
                            </DropdownMenuItem>
                          ) : null}
                          {['DRAFT', 'IN_PROGRESS'].includes(count.status) && canApprove ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: count.id, action: 'approve' })
                              }
                            >
                              <Check />
                              Complete count
                            </DropdownMenuItem>
                          ) : null}
                          {['DRAFT', 'IN_PROGRESS'].includes(count.status) && canCount ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({ id: count.id, action: 'cancel' })
                                }
                              >
                                <X />
                                Cancel count
                              </DropdownMenuItem>
                            </>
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New stock count</DialogTitle>
            <DialogDescription>
              The backend snapshots all current stock lines for the selected warehouse.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Warehouse</Label>
              <Select value={createWarehouseId} onValueChange={setCreateWarehouseId}>
                <SelectTrigger aria-label="Warehouse">
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="count-date">Count date</Label>
              <Input
                id="count-date"
                type="date"
                value={createDate}
                onChange={(event) => setCreateDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="count-note">Note</Label>
              <Textarea
                id="count-note"
                value={createNote}
                onChange={(event) => setCreateNote(event.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Create count
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Enter counted quantities</DialogTitle>
            <DialogDescription>
              {editTarget?.countNumber} · Leave a line blank until it is counted.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {editItems.map((item, index) => (
              <div
                key={item.productId}
                className="grid items-center gap-2 rounded-md border p-2 sm:grid-cols-[1fr_100px_120px_90px]"
              >
                <div>
                  <p className="text-sm font-medium">{item.product?.name ?? item.productId}</p>
                  <p className="text-muted-foreground font-mono text-[10px]">{item.product?.sku}</p>
                </div>
                <div className="text-xs">
                  <p className="text-muted-foreground">System</p>
                  <p>{formatQuantity(item.systemQuantity)}</p>
                </div>
                <Input
                  type="number"
                  step="0.0001"
                  min="0"
                  value={item.countedQuantity ?? ''}
                  onChange={(event) =>
                    setEditItems((current) =>
                      current.map((currentItem, currentIndex) =>
                        currentIndex === index
                          ? { ...currentItem, countedQuantity: event.target.value }
                          : currentItem,
                      ),
                    )
                  }
                  aria-label={`Counted quantity for ${item.product?.name ?? item.productId}`}
                />
                <div className="text-xs">
                  <p className="text-muted-foreground">Difference</p>
                  <p>{formatQuantity(item.difference)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending || !canEditStatus}
            >
              {updateMutation.isPending ? <Loader2 className="animate-spin" /> : null}
              Save counts
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.countNumber ?? 'Stock count'}</DialogTitle>
            <DialogDescription>{detail?.warehouse.name}</DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <StatusBadge status={detail.status} />
                <span className="text-muted-foreground text-xs">
                  {formatDateTime(detail.countDate)}
                </span>
              </div>
              <p>{detail.note || 'No note'}</p>
              <div className="space-y-2">
                {detail.items.map((item) => (
                  <div key={item.id ?? item.productId} className="rounded-md border p-2">
                    <p className="font-medium">{item.product?.name ?? item.productId}</p>
                    <p className="text-muted-foreground text-xs">
                      System {formatQuantity(item.systemQuantity)} · Counted{' '}
                      {formatQuantity(item.countedQuantity)} · Difference{' '}
                      {formatQuantity(item.difference)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
