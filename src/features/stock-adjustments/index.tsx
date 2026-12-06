import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Loader2, Pencil, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LineItemsEditor } from '@/components/shared/line-items-editor';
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
import { useProductOptions, useWarehouseOptions } from '@/hooks/use-resource-options';
import { getApiErrorMessage } from '@/lib/api-error';
import { api as http } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatDateTime, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Adjustment = Required<Schema<'StockAdjustment'>>;
type AdjustmentItem = {
  id?: string;
  productId: string;
  countedQuantity: string;
  unitCost?: string;
  systemQuantity?: string;
  difference?: string;
  product?: { id: string; name: string; sku: string };
};
type AdjustmentWithItems = Omit<Adjustment, 'items'> & { items: AdjustmentItem[] };

const adjustmentsApi = createResourceApi<AdjustmentWithItems>('/stock-adjustments');

function AdjustmentDialog({
  open,
  onOpenChange,
  adjustment,
  warehouseOptions,
  productOptions,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adjustment: AdjustmentWithItems | null;
  warehouseOptions: Array<{ label: string; value: string }>;
  productOptions: Array<{ label: string; value: string }>;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [warehouseId, setWarehouseId] = useState(adjustment?.warehouseId ?? '');
  const [reason, setReason] = useState(adjustment?.reason ?? '');
  const [note, setNote] = useState(adjustment?.note ?? '');
  const [items, setItems] = useState<
    Array<{ productId: string; countedQuantity: string; unitCost: string }>
  >(
    adjustment?.items.map((item) => ({
      productId: item.productId,
      countedQuantity: item.countedQuantity,
      unitCost: item.unitCost ?? '',
    })) ?? [],
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!warehouseId) throw new Error('Warehouse is required');
      if (!reason.trim()) throw new Error('Reason is required');
      if (items.length === 0) throw new Error('Add at least one item');
      if (items.some((item) => !item.productId || !item.countedQuantity)) {
        throw new Error('Every item needs a product and counted quantity');
      }

      const payload = {
        ...(adjustment ? {} : { warehouseId }),
        reason,
        note: note || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          countedQuantity: item.countedQuantity,
          unitCost: item.unitCost || undefined,
        })),
      };

      if (adjustment) {
        await adjustmentsApi.update(adjustment.id, payload);
      } else {
        await adjustmentsApi.create(payload);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] });
      toast.success(adjustment ? 'Stock adjustment updated' : 'Stock adjustment created');
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => {
      toast.error('Could not save stock adjustment', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{adjustment ? 'Edit stock adjustment' : 'New stock adjustment'}</DialogTitle>
          <DialogDescription>
            Record counted quantities. Approving the adjustment applies the differences to stock.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Warehouse</Label>
              <Select
                value={warehouseId}
                onValueChange={setWarehouseId}
                disabled={Boolean(adjustment)}
              >
                <SelectTrigger aria-label="Warehouse">
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouseOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adjustment-reason">Reason</Label>
              <Input
                id="adjustment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Damaged, expired, recount…"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Items</Label>
            <LineItemsEditor
              items={items}
              onChange={setItems}
              productOptions={productOptions}
              columns={[
                { key: 'countedQuantity', label: 'Counted qty', kind: 'quantity' },
                { key: 'unitCost', label: 'Unit cost', kind: 'money' },
              ]}
              createItem={() => ({ productId: '', countedQuantity: '', unitCost: '' })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adjustment-note">Note</Label>
            <Textarea
              id="adjustment-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : null}
              Save adjustment
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function StockAdjustmentsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdjustmentWithItems | null>(null);
  const [detail, setDetail] = useState<AdjustmentWithItems | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('inventory.view') ?? false;
  const canAdjust = user?.permissions.includes('inventory.adjust') ?? false;
  const canApprove = user?.permissions.includes('inventory.approve') ?? false;
  const queryClient = useQueryClient();
  const warehouses = useWarehouseOptions(selectedStoreId, canView);
  const products = useProductOptions(canView);

  const query = useQuery({
    queryKey: ['stock-adjustments', page, limit, debouncedSearch, status, warehouseId],
    queryFn: ({ signal }) =>
      adjustmentsApi.list(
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

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'cancel' }) => {
      await http.post(`/stock-adjustments/${id}/${action}`);
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] });
      toast.success(
        variables.action === 'approve' ? 'Stock adjustment approved' : 'Stock adjustment cancelled',
      );
    },
    onError: (error) => {
      toast.error('Could not update stock adjustment', {
        description: getApiErrorMessage(error),
      });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const adjustments = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock adjustments"
        description="Reconcile physical counts with system stock."
        actions={
          canAdjust ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              New adjustment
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
              placeholder="Search adjustments…"
              className="pl-9"
              aria-label="Search stock adjustments"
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
            <SelectTrigger className="w-[160px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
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
              title="Could not load stock adjustments"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : adjustments.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={SlidersHorizontal}
              title="No stock adjustments"
              description="Create an adjustment when physical counts differ from system stock."
              action={
                canAdjust ? (
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus />
                    New adjustment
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
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustments.map((adjustment) => (
                  <TableRow key={adjustment.id}>
                    <TableCell className="font-mono text-xs">
                      {adjustment.adjustmentNumber}
                    </TableCell>
                    <TableCell>{adjustment.warehouse.name}</TableCell>
                    <TableCell className="max-w-[240px] truncate">{adjustment.reason}</TableCell>
                    <TableCell>
                      <StatusBadge status={adjustment.status} />
                    </TableCell>
                    <TableCell>{formatDateTime(adjustment.createdAt)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${adjustment.adjustmentNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setDetail(adjustment)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {adjustment.status === 'DRAFT' && canAdjust ? (
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(adjustment);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                          {adjustment.status === 'DRAFT' && canApprove ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({
                                  id: adjustment.id,
                                  action: 'approve',
                                })
                              }
                            >
                              <Check />
                              Approve
                            </DropdownMenuItem>
                          ) : null}
                          {adjustment.status === 'DRAFT' && canAdjust ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({
                                    id: adjustment.id,
                                    action: 'cancel',
                                  })
                                }
                              >
                                <X />
                                Cancel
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

      {formOpen ? (
        <AdjustmentDialog
          key={editing?.id ?? 'new'}
          open={formOpen}
          onOpenChange={setFormOpen}
          adjustment={editing}
          warehouseOptions={warehouses.options}
          productOptions={products.options}
          onSaved={() => {
            setEditing(null);
            void query.refetch();
          }}
        />
      ) : null}

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.adjustmentNumber ?? 'Stock adjustment'}</DialogTitle>
            <DialogDescription>{detail?.warehouse.name}</DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <StatusBadge status={detail.status} />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Created</p>
                  <p>{formatDateTime(detail.createdAt)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground text-xs">Reason</p>
                  <p>{detail.reason}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground text-xs">Note</p>
                  <p>{detail.note || '—'}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs">Items</p>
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
