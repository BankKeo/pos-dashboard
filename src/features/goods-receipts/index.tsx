import { useMemo, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Loader2, PackageCheck, Plus, Search } from 'lucide-react';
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
import { formatDate, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type GoodsReceiptItem = {
  id: string;
  productId: string;
  orderedQuantity: string;
  receivedQuantity: string;
  unitCost: string;
  product?: { id: string; name: string; sku: string };
};
type GoodsReceiptRow = Omit<
  Required<Schema<'GoodsReceipt'>>,
  'items' | 'purchaseOrder' | 'warehouse' | 'supplier'
> & {
  items: GoodsReceiptItem[];
  purchaseOrder?: { id: string; orderNumber: string; status: string } | null;
  warehouse?: { id: string; name: string; code: string } | null;
  supplier?: { id: string; name: string; code: string } | null;
};
type PurchaseOrder = Required<Schema<'PurchaseOrder'>>;
type PurchaseOrderItem = {
  productId: string;
  quantity: string;
  receivedQuantity: string;
  unitCost: string;
  product?: { id: string; name: string; sku: string };
};
type PurchaseOrderWithItems = Omit<PurchaseOrder, 'items'> & { items: PurchaseOrderItem[] };

const receiptsApi = createResourceApi<GoodsReceiptRow>('/goods-receipts');
const ordersApi = createResourceApi<PurchaseOrderWithItems>('/purchase-orders');

export function GoodsReceiptsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [receivedQuantities, setReceivedQuantities] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<GoodsReceiptRow | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const canView = user?.permissions.includes('goods_receipts.view') ?? false;
  const canCreate = user?.permissions.includes('goods_receipts.create') ?? false;
  const canComplete = user?.permissions.includes('goods_receipts.complete') ?? false;
  const warehouses = useWarehouseOptions(selectedStoreId, canView);

  const receivableOrdersQuery = useQuery({
    queryKey: ['purchase-orders', 'receivable'],
    queryFn: async ({ signal }) => {
      const [approved, partial] = await Promise.all([
        ordersApi.list(
          { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc', status: 'APPROVED' },
          signal,
        ),
        ordersApi.list(
          {
            page: 1,
            limit: 100,
            sortBy: 'createdAt',
            sortOrder: 'desc',
            status: 'PARTIALLY_RECEIVED',
          },
          signal,
        ),
      ]);

      return [...approved.data, ...partial.data];
    },
    staleTime: 60_000,
    enabled: canView && createOpen,
  });

  const selectedOrderQuery = useQuery({
    queryKey: ['purchase-orders', 'detail', selectedOrderId],
    queryFn: ({ signal }) => ordersApi.detail(selectedOrderId, signal),
    enabled: Boolean(selectedOrderId) && createOpen,
  });

  const orderOptions = useMemo(
    () =>
      (receivableOrdersQuery.data ?? []).map((order) => ({
        label: `${order.orderNumber} · ${order.supplier?.name ?? order.supplierId}`,
        value: order.id,
      })),
    [receivableOrdersQuery.data],
  );

  const query = useQuery({
    queryKey: ['goods-receipts', page, limit, debouncedSearch, status, warehouseId],
    queryFn: ({ signal }) =>
      receiptsApi.list(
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
      const order = selectedOrderQuery.data;
      if (!order) throw new Error('Select a purchase order');

      const items = order.items
        .map((item) => ({
          productId: item.productId,
          receivedQuantity: receivedQuantities[item.productId] ?? '',
          unitCost: item.unitCost,
        }))
        .filter((item) => Number(item.receivedQuantity) > 0);

      if (items.length === 0) throw new Error('Enter a received quantity for at least one item');

      await receiptsApi.create({
        purchaseOrderId: order.id,
        warehouseId: order.warehouseId,
        receiptDate,
        note: note || undefined,
        items,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['goods-receipts'] });
      toast.success('Goods receipt created as draft');
      setCreateOpen(false);
      setSelectedOrderId('');
      setReceivedQuantities({});
      setNote('');
    },
    onError: (error) => {
      toast.error('Could not create goods receipt', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const completeMutation = useMutation({
    mutationFn: async (id: string) => {
      await http.post(`/goods-receipts/${id}/complete`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['goods-receipts'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Goods receipt completed and stock updated');
    },
    onError: (error) => {
      toast.error('Could not complete goods receipt', { description: getApiErrorMessage(error) });
    },
  });

  const handleOrderChange = (orderId: string) => {
    setSelectedOrderId(orderId);
    const order = (receivableOrdersQuery.data ?? []).find((candidate) => candidate.id === orderId);
    setReceivedQuantities(
      Object.fromEntries(
        (order?.items ?? []).map((item) => [
          item.productId,
          String(Math.max(0, Number(item.quantity) - Number(item.receivedQuantity))),
        ]),
      ),
    );
  };

  if (!canView) {
    return <UnauthorizedState />;
  }

  const receipts = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goods receipts"
        description="Receive stock against approved purchase orders."
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              New goods receipt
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
              placeholder="Search goods receipts…"
              className="pl-9"
              aria-label="Search goods receipts"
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
              title="Could not load goods receipts"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : receipts.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={PackageCheck}
              title="No goods receipts"
              description="Receive stock against an approved purchase order."
              action={
                canCreate ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus />
                    New goods receipt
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
                  <TableHead>Purchase order</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipts.map((receipt) => (
                  <TableRow key={receipt.id}>
                    <TableCell className="font-mono text-xs">{receipt.receiptNumber}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {receipt.purchaseOrder?.orderNumber ?? receipt.purchaseOrderId}
                    </TableCell>
                    <TableCell>{receipt.supplier?.name ?? '—'}</TableCell>
                    <TableCell>{receipt.warehouse?.name ?? '—'}</TableCell>
                    <TableCell>
                      <StatusBadge status={receipt.status} />
                    </TableCell>
                    <TableCell>{formatDate(receipt.receiptDate)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${receipt.receiptNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setDetail(receipt)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {receipt.status === 'DRAFT' && canComplete ? (
                            <DropdownMenuItem onClick={() => completeMutation.mutate(receipt.id)}>
                              <Check />
                              Complete receipt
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>New goods receipt</DialogTitle>
            <DialogDescription>
              Choose an approved purchase order, then enter received quantities.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Purchase order</Label>
              <Select value={selectedOrderId} onValueChange={handleOrderChange}>
                <SelectTrigger aria-label="Purchase order">
                  <SelectValue placeholder="Select purchase order" />
                </SelectTrigger>
                <SelectContent>
                  {orderOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="receipt-date">Receipt date</Label>
              <Input
                id="receipt-date"
                type="date"
                value={receiptDate}
                onChange={(event) => setReceiptDate(event.target.value)}
              />
            </div>
            {selectedOrderQuery.isPending ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin" />
              </div>
            ) : selectedOrderQuery.data ? (
              <div className="space-y-2">
                <Label>Items</Label>
                {selectedOrderQuery.data.items.map((item) => (
                  <div
                    key={item.productId}
                    className="grid items-center gap-3 rounded-md border p-2 sm:grid-cols-[1fr_100px_120px]"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.product?.name ?? item.productId}</p>
                      <p className="text-muted-foreground font-mono text-[10px]">
                        {item.product?.sku} · ordered {formatQuantity(item.quantity)} · received{' '}
                        {formatQuantity(item.receivedQuantity)}
                      </p>
                    </div>
                    <div className="text-xs">
                      <p className="text-muted-foreground">Remaining</p>
                      <p>{formatQuantity(Number(item.quantity) - Number(item.receivedQuantity))}</p>
                    </div>
                    <Input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={receivedQuantities[item.productId] ?? ''}
                      onChange={(event) =>
                        setReceivedQuantities((current) => ({
                          ...current,
                          [item.productId]: event.target.value,
                        }))
                      }
                      aria-label={`Received quantity for ${item.product?.name ?? item.productId}`}
                    />
                  </div>
                ))}
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="receipt-note">Note</Label>
              <Textarea
                id="receipt-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Create draft receipt
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.receiptNumber ?? 'Goods receipt'}</DialogTitle>
            <DialogDescription>{detail?.purchaseOrder?.orderNumber}</DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <StatusBadge status={detail.status} />
                <span className="text-muted-foreground text-xs">
                  {formatDate(detail.receiptDate)}
                </span>
              </div>
              <p>{detail.note || 'No note'}</p>
              <div className="space-y-2">
                {detail.items.map((item) => (
                  <div key={item.id} className="rounded-md border p-2">
                    <p className="font-medium">{item.product?.name ?? item.productId}</p>
                    <p className="text-muted-foreground text-xs">
                      Ordered {formatQuantity(item.orderedQuantity)} · Received{' '}
                      {formatQuantity(item.receivedQuantity)}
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
