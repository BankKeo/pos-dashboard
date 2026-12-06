import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Eye, Loader2, Pencil, Plus, Search, X } from 'lucide-react';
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
import {
  useProductOptions,
  useSupplierOptions,
  useWarehouseOptions,
} from '@/hooks/use-resource-options';
import { getApiErrorMessage } from '@/lib/api-error';
import { api as http } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDate, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type PurchaseOrderItem = {
  id?: string;
  productId: string;
  quantity: string;
  unitCost: string;
  discountAmount?: string | null;
  taxAmount?: string | null;
  product?: { id: string; name: string; sku: string };
};
type PurchaseOrderWithItems = Omit<Required<Schema<'PurchaseOrder'>>, 'items'> & {
  items: PurchaseOrderItem[];
};

const api = createResourceApi<PurchaseOrderWithItems>('/purchase-orders');

interface OrderFormState {
  supplierId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate: string;
  note: string;
  items: Array<{
    productId: string;
    quantity: string;
    unitCost: string;
    discountAmount: string;
    taxAmount: string;
  }>;
}

function emptyForm(): OrderFormState {
  return {
    supplierId: '',
    warehouseId: '',
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDate: '',
    note: '',
    items: [],
  };
}

function OrderDialog({
  open,
  onOpenChange,
  order,
  storeId,
  supplierOptions,
  warehouseOptions,
  productOptions,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: PurchaseOrderWithItems | null;
  storeId: string;
  supplierOptions: Array<{ label: string; value: string }>;
  warehouseOptions: Array<{ label: string; value: string }>;
  productOptions: Array<{ label: string; value: string }>;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<OrderFormState>(() =>
    order
      ? {
          supplierId: order.supplierId,
          warehouseId: order.warehouseId,
          orderDate: order.orderDate.slice(0, 10),
          expectedDate: order.expectedDate?.slice(0, 10) ?? '',
          note: order.note ?? '',
          items: order.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            discountAmount: item.discountAmount ?? '',
            taxAmount: item.taxAmount ?? '',
          })),
        }
      : emptyForm(),
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!storeId) throw new Error('Select a store first');
      if (!form.supplierId || !form.warehouseId) {
        throw new Error('Supplier and warehouse are required');
      }
      if (form.items.length === 0) throw new Error('Add at least one item');
      if (form.items.some((item) => !item.productId || !item.quantity || !item.unitCost)) {
        throw new Error('Every item needs a product, quantity and unit cost');
      }

      const payload = {
        ...(order ? {} : { storeId }),
        supplierId: form.supplierId,
        warehouseId: form.warehouseId,
        orderDate: form.orderDate,
        expectedDate: form.expectedDate || null,
        note: form.note || undefined,
        items: form.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          discountAmount: item.discountAmount || undefined,
          taxAmount: item.taxAmount || undefined,
        })),
      };

      if (order) {
        await api.update(order.id, payload);
      } else {
        await api.create(payload);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success(order ? 'Purchase order updated' : 'Purchase order created');
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => {
      toast.error('Could not save purchase order', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{order ? 'Edit purchase order' : 'New purchase order'}</DialogTitle>
          <DialogDescription>
            Order stock from a supplier. Approval is required before goods can be received.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Supplier</Label>
              <Select
                value={form.supplierId}
                onValueChange={(value) => setForm((current) => ({ ...current, supplierId: value }))}
              >
                <SelectTrigger aria-label="Supplier">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {supplierOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Warehouse</Label>
              <Select
                value={form.warehouseId}
                onValueChange={(value) =>
                  setForm((current) => ({ ...current, warehouseId: value }))
                }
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
              <Label htmlFor="po-order-date">Order date</Label>
              <Input
                id="po-order-date"
                type="date"
                value={form.orderDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, orderDate: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-expected-date">Expected date</Label>
              <Input
                id="po-expected-date"
                type="date"
                value={form.expectedDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, expectedDate: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Items</Label>
            <LineItemsEditor
              items={form.items}
              onChange={(items) => setForm((current) => ({ ...current, items }))}
              productOptions={productOptions}
              columns={[
                { key: 'quantity', label: 'Quantity', kind: 'quantity' },
                { key: 'unitCost', label: 'Unit cost', kind: 'money' },
                { key: 'discountAmount', label: 'Discount', kind: 'money' },
                { key: 'taxAmount', label: 'Tax', kind: 'money' },
              ]}
              createItem={() => ({
                productId: '',
                quantity: '',
                unitCost: '',
                discountAmount: '',
                taxAmount: '',
              })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="po-note">Note</Label>
            <Textarea
              id="po-note"
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : null}
              Save purchase order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PurchaseOrdersPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PurchaseOrderWithItems | null>(null);
  const [detail, setDetail] = useState<PurchaseOrderWithItems | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const canView = user?.permissions.includes('purchase_orders.view') ?? false;
  const canCreate = user?.permissions.includes('purchase_orders.create') ?? false;
  const canUpdate = user?.permissions.includes('purchase_orders.update') ?? false;
  const canApprove = user?.permissions.includes('purchase_orders.approve') ?? false;
  const canCancel = user?.permissions.includes('purchase_orders.cancel') ?? false;
  const suppliers = useSupplierOptions(canView);
  const warehouses = useWarehouseOptions(selectedStoreId, canView);
  const products = useProductOptions(canView);

  const query = useQuery({
    queryKey: [
      'purchase-orders',
      page,
      limit,
      debouncedSearch,
      status,
      supplierId,
      selectedStoreId,
    ],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          supplierId: supplierId || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'cancel' }) => {
      await http.post(`/purchase-orders/${id}/${action}`);
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success(
        variables.action === 'approve' ? 'Purchase order approved' : 'Purchase order cancelled',
      );
    },
    onError: (error) => {
      toast.error('Could not update purchase order', { description: getApiErrorMessage(error) });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const orders = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase orders"
        description="Order stock from suppliers and track receiving status."
        actions={
          canCreate ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              New purchase order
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
              placeholder="Search purchase orders…"
              className="pl-9"
              aria-label="Search purchase orders"
            />
          </div>
          <Select
            value={supplierId || 'all'}
            onValueChange={(value) => {
              setSupplierId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]" aria-label="Filter by supplier">
              <SelectValue placeholder="Supplier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All suppliers</SelectItem>
              {suppliers.options.map((option) => (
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
            <SelectTrigger className="w-[190px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="PARTIALLY_RECEIVED">Partially received</SelectItem>
              <SelectItem value="RECEIVED">Received</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load purchase orders"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : orders.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={ClipboardList}
              title="No purchase orders"
              description="Create a purchase order to start receiving stock."
              action={
                canCreate ? (
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus />
                    New purchase order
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
                  <TableHead>Supplier</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Order date</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">{order.orderNumber}</TableCell>
                    <TableCell>{order.supplier.name}</TableCell>
                    <TableCell>{order.warehouse.name}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(order.totalAmount)}</TableCell>
                    <TableCell>{formatDate(order.orderDate)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${order.orderNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem onClick={() => setDetail(order)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {order.status === 'DRAFT' && canUpdate ? (
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(order);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                          {order.status === 'DRAFT' && canApprove ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: order.id, action: 'approve' })
                              }
                            >
                              <Check />
                              Approve
                            </DropdownMenuItem>
                          ) : null}
                          {['DRAFT', 'APPROVED'].includes(order.status) && canCancel ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({ id: order.id, action: 'cancel' })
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
        <OrderDialog
          key={editing?.id ?? 'new'}
          open={formOpen}
          onOpenChange={setFormOpen}
          order={editing}
          storeId={selectedStoreId}
          supplierOptions={suppliers.options}
          warehouseOptions={warehouses.options}
          productOptions={products.options}
          onSaved={() => {
            setEditing(null);
            void query.refetch();
          }}
        />
      ) : null}

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.orderNumber ?? 'Purchase order'}</DialogTitle>
            <DialogDescription>
              {detail ? `${detail.supplier.name} · ${detail.warehouse.name}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <StatusBadge status={detail.status} />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Order date</p>
                  <p>{formatDate(detail.orderDate)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Expected</p>
                  <p>{detail.expectedDate ? formatDate(detail.expectedDate) : '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Total</p>
                  <p>{formatAmount(detail.totalAmount)}</p>
                </div>
              </div>
              <p>{detail.note || 'No note'}</p>
              <div className="space-y-2">
                {detail.items.map((item) => (
                  <div
                    key={item.id ?? item.productId}
                    className="flex items-center justify-between gap-3 rounded-md border p-2"
                  >
                    <div>
                      <p className="font-medium">{item.product?.name ?? item.productId}</p>
                      <p className="text-muted-foreground text-xs">
                        Qty {formatQuantity(item.quantity)} · Cost {formatAmount(item.unitCost)}
                      </p>
                    </div>
                    <p className="text-sm">
                      {formatAmount(Number(item.quantity) * Number(item.unitCost))}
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
