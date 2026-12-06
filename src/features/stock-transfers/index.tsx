import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Loader2, Plus, Search, Truck, X } from 'lucide-react';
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

type StockTransfer = Required<Schema<'StockTransfer'>>;
type TransferItem = {
  id?: string;
  productId: string;
  quantity: string;
  product?: { id: string; name: string; sku: string };
};
type StockTransferWithItems = Omit<StockTransfer, 'items'> & { items: TransferItem[] };

const transfersApi = createResourceApi<StockTransferWithItems>('/stock-transfers');

export function StockTransfersPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [fromWarehouseId, setFromWarehouseId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [items, setItems] = useState<Array<{ productId: string; quantity: string }>>([]);
  const [detail, setDetail] = useState<StockTransferWithItems | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const canView = user?.permissions.includes('stock_transfers.view') ?? false;
  const canTransfer = user?.permissions.includes('inventory.transfer') ?? false;
  const canApprove = user?.permissions.includes('inventory.approve') ?? false;
  const warehouses = useWarehouseOptions(selectedStoreId, canView);
  const products = useProductOptions(canView);

  const query = useQuery({
    queryKey: ['stock-transfers', page, limit, debouncedSearch, status, fromWarehouseId],
    queryFn: ({ signal }) =>
      transfersApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          fromWarehouseId: fromWarehouseId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!fromId || !toId) throw new Error('Source and destination warehouses are required');
      if (fromId === toId) throw new Error('Warehouses must be different');
      if (items.length === 0) throw new Error('Add at least one item');
      if (items.some((item) => !item.productId || !item.quantity)) {
        throw new Error('Every item needs a product and quantity');
      }

      await transfersApi.create({
        fromWarehouseId: fromId,
        toWarehouseId: toId,
        transferDate,
        note: note || undefined,
        items,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
      toast.success('Stock transfer created');
      setCreateOpen(false);
      setItems([]);
      setNote('');
    },
    onError: (error) => {
      toast.error('Could not create stock transfer', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      id,
      action,
    }: {
      id: string;
      action: 'approve' | 'complete' | 'cancel';
    }) => {
      await http.post(`/stock-transfers/${id}/${action}`);
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
      toast.success(
        variables.action === 'approve'
          ? 'Transfer approved'
          : variables.action === 'complete'
            ? 'Transfer completed'
            : 'Transfer cancelled',
      );
    },
    onError: (error) => {
      toast.error('Could not update stock transfer', { description: getApiErrorMessage(error) });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const transfers = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock transfers"
        description="Move stock between warehouses with approval and completion steps."
        actions={
          canTransfer ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              New transfer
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
              placeholder="Search transfers…"
              className="pl-9"
              aria-label="Search stock transfers"
            />
          </div>
          <Select
            value={fromWarehouseId || 'all'}
            onValueChange={(value) => {
              setFromWarehouseId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[190px]" aria-label="Filter by source warehouse">
              <SelectValue placeholder="From warehouse" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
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
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="IN_TRANSIT">In transit</SelectItem>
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
              title="Could not load stock transfers"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : transfers.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Truck}
              title="No stock transfers"
              description="Transfer stock between warehouses when needed."
              action={
                canTransfer ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus />
                    New transfer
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
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-mono text-xs">{transfer.transferNumber}</TableCell>
                    <TableCell>{transfer.fromWarehouse.name}</TableCell>
                    <TableCell>{transfer.toWarehouse.name}</TableCell>
                    <TableCell>
                      <StatusBadge status={transfer.status} />
                    </TableCell>
                    <TableCell>{formatDateTime(transfer.transferDate)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${transfer.transferNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setDetail(transfer)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {transfer.status === 'DRAFT' && canApprove ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: transfer.id, action: 'approve' })
                              }
                            >
                              <Check />
                              Approve
                            </DropdownMenuItem>
                          ) : null}
                          {transfer.status === 'APPROVED' && canTransfer ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: transfer.id, action: 'complete' })
                              }
                            >
                              <Check />
                              Complete
                            </DropdownMenuItem>
                          ) : null}
                          {['DRAFT', 'APPROVED'].includes(transfer.status) && canTransfer ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({ id: transfer.id, action: 'cancel' })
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>New stock transfer</DialogTitle>
            <DialogDescription>
              Move stock from one warehouse to another. Approval and completion are separate steps.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>From warehouse</Label>
                <Select value={fromId} onValueChange={setFromId}>
                  <SelectTrigger aria-label="From warehouse">
                    <SelectValue placeholder="Source warehouse" />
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
                <Label>To warehouse</Label>
                <Select value={toId} onValueChange={setToId}>
                  <SelectTrigger aria-label="To warehouse">
                    <SelectValue placeholder="Destination warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.options
                      .filter((option) => option.value !== fromId)
                      .map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="transfer-date">Transfer date</Label>
                <Input
                  id="transfer-date"
                  type="date"
                  value={transferDate}
                  onChange={(event) => setTransferDate(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transfer-note">Note</Label>
                <Textarea
                  id="transfer-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Items</Label>
              <LineItemsEditor
                items={items}
                onChange={setItems}
                productOptions={products.options}
                columns={[{ key: 'quantity', label: 'Quantity', kind: 'quantity' }]}
                createItem={() => ({ productId: '', quantity: '' })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Create transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.transferNumber ?? 'Stock transfer'}</DialogTitle>
            <DialogDescription>
              {detail ? `${detail.fromWarehouse.name} → ${detail.toWarehouse.name}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <StatusBadge status={detail.status} />
                <span className="text-muted-foreground text-xs">
                  {formatDateTime(detail.transferDate)}
                </span>
              </div>
              <p>{detail.note || 'No note'}</p>
              <div className="space-y-2">
                {detail.items.map((item) => (
                  <div key={item.id ?? item.productId} className="rounded-md border p-2">
                    <p className="font-medium">{item.product?.name ?? item.productId}</p>
                    <p className="text-muted-foreground text-xs">
                      Quantity {formatQuantity(item.quantity)}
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
