import { useMemo, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, Plus, Search, Undo2, X } from 'lucide-react';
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
  DialogFooter,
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
import { useAuth } from '@/features/auth/hooks/use-auth';
import { RefundDialog } from '@/features/refunds/components/refund-dialog';
import { salesApi } from '@/features/sales/api';
import type { SaleDetail } from '@/features/sales/types';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { api as http } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDateTime, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type RefundItem = {
  id: string;
  productId: string;
  quantity: string;
  refundAmount: string;
  product?: { id: string; name: string; sku: string };
  saleItem?: { id: string; productName: string; sku: string };
};
type RefundRow = Omit<Required<Schema<'Refund'>>, 'items'> & {
  sale?: { id: string; saleNumber: string; status: string } | null;
  store?: { id: string; name: string; code: string } | null;
  cashier?: { id: string; name: string; username: string } | null;
  items: RefundItem[];
};

const refundsApi = createResourceApi<RefundRow>('/refunds');

export function RefundsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detail, setDetail] = useState<RefundRow | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState('');
  const [refundSale, setRefundSale] = useState<SaleDetail | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('refunds.view') ?? false;
  const canCreate = user?.permissions.includes('refunds.create') ?? false;
  const canApprove =
    (user?.permissions.includes('refunds.approve') ?? false) &&
    (user?.permissions.includes('payments.refund') ?? false);

  const query = useQuery({
    queryKey: ['refunds', page, limit, debouncedSearch, status, from, to, selectedStoreId],
    queryFn: ({ signal }) =>
      refundsApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          refundFrom: from || undefined,
          refundTo: to || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const refundableSalesQuery = useQuery({
    queryKey: ['sales', 'refundable', selectedStoreId],
    queryFn: ({ signal }) =>
      salesApi.list(
        {
          page: 1,
          limit: 100,
          sortBy: 'soldAt',
          sortOrder: 'desc',
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canCreate && pickerOpen,
  });

  const refundableSales = useMemo(
    () =>
      (refundableSalesQuery.data?.data ?? []).filter((sale) =>
        ['COMPLETED', 'PARTIALLY_REFUNDED'].includes(sale.status),
      ),
    [refundableSalesQuery.data],
  );
  const selectedSale = refundableSales.find((sale) => sale.id === selectedSaleId) ?? null;

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'complete' | 'cancel' }) => {
      await http.post(`/refunds/${id}/${action}`);
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['refunds'] });
      await queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success(variables.action === 'complete' ? 'Refund completed' : 'Refund cancelled');
    },
    onError: (error) => {
      toast.error('Could not update refund', { description: getApiErrorMessage(error) });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const refunds = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Refunds"
        description="Create, approve and track refunds against completed sales."
        actions={
          canCreate ? (
            <Button onClick={() => setPickerOpen(true)}>
              <Plus />
              New refund
            </Button>
          ) : undefined
        }
      />

      <Card className="gap-0 py-0">
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[1fr_170px_150px_150px]">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search refund number or reason…"
              className="pl-9"
              aria-label="Search refunds"
            />
          </div>
          <Select
            value={status || 'all'}
            onValueChange={(value) => {
              setStatus(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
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
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load refunds"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : refunds.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Undo2}
              title="No refunds found"
              description="Refunds created against completed sales will appear here."
              action={
                canCreate ? (
                  <Button onClick={() => setPickerOpen(true)}>
                    <Plus />
                    New refund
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
                  <TableHead>Refund</TableHead>
                  <TableHead>Sale</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((refund) => (
                  <TableRow key={refund.id}>
                    <TableCell className="font-mono text-xs">{refund.refundNumber}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {refund.sale?.saleNumber ?? refund.saleId}
                    </TableCell>
                    <TableCell>{formatDateTime(refund.createdAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={refund.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {formatAmount(refund.refundAmount)}
                    </TableCell>
                    <TableCell>{refund.paymentMethod.replaceAll('_', ' ')}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${refund.refundNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setDetail(refund)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {refund.status === 'DRAFT' && canApprove ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: refund.id, action: 'complete' })
                              }
                            >
                              <Check />
                              Complete refund
                            </DropdownMenuItem>
                          ) : null}
                          {refund.status === 'DRAFT' && canCreate ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({ id: refund.id, action: 'cancel' })
                                }
                              >
                                <X />
                                Cancel refund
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

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select a sale to refund</DialogTitle>
            <DialogDescription>
              Only completed and partially refunded sales can be refunded.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Sale</Label>
            <Select value={selectedSaleId} onValueChange={setSelectedSaleId}>
              <SelectTrigger>
                <SelectValue placeholder="Select sale" />
              </SelectTrigger>
              <SelectContent>
                {refundableSales.map((sale) => (
                  <SelectItem key={sale.id} value={sale.id}>
                    {sale.saleNumber} · {sale.customer?.name ?? 'Walk-in'} ·{' '}
                    {formatAmount(sale.totalAmount)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPickerOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!selectedSale}
              onClick={() => {
                setRefundSale(selectedSale);
                setPickerOpen(false);
              }}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RefundDialog
        key={refundSale?.id ?? 'none'}
        sale={refundSale}
        open={refundSale !== null}
        onOpenChange={(open) => {
          if (!open) setRefundSale(null);
        }}
        onCreated={() => {
          setRefundSale(null);
          setSelectedSaleId('');
          void query.refetch();
        }}
      />

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detail?.refundNumber ?? 'Refund'}</DialogTitle>
            <DialogDescription>
              {detail?.sale?.saleNumber ? `Sale ${detail.sale.saleNumber}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <StatusBadge status={detail.status} />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Amount</p>
                  <p>{formatAmount(detail.refundAmount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Method</p>
                  <p>{detail.paymentMethod.replaceAll('_', ' ')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Created</p>
                  <p>{formatDateTime(detail.createdAt)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground text-xs">Reason</p>
                  <p>{detail.reason}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs">Items</p>
                {detail.items.map((item) => (
                  <div key={item.id} className="rounded-md border p-2">
                    <p className="font-medium">
                      {item.saleItem?.productName ?? item.product?.name ?? item.productId}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Qty {formatQuantity(item.quantity)} · {formatAmount(item.refundAmount)}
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
