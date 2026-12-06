import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Eye, Printer, ReceiptText, Search, Undo2 } from 'lucide-react';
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
import { ReceiptDialog } from '@/features/receipts/components/receipt-dialog';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatAmount, formatDateTime } from '@/lib/utils';
import { salesApi, voidSale } from '../api';
import type { SaleDetail } from '../types';

export function SalesPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<SaleDetail | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('sales.view') ?? false;
  const canVoid = user?.permissions.includes('sales.void') ?? false;
  const canReceipt = user?.permissions.includes('receipts.view') ?? false;

  const query = useQuery({
    queryKey: ['sales', page, limit, debouncedSearch, status, from, to, selectedStoreId],
    queryFn: ({ signal }) =>
      salesApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          sortBy: 'soldAt',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          soldFrom: from || undefined,
          soldTo: to || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const voidMutation = useMutation({
    mutationFn: async () => {
      if (!voidTarget) throw new Error('No sale selected');
      if (!voidReason.trim()) throw new Error('Void reason is required');
      return voidSale(voidTarget.id, voidReason);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Sale voided');
      setVoidTarget(null);
      setVoidReason('');
    },
    onError: (error) => {
      toast.error('Could not void sale', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const sales = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Sales" description="Review completed sales, payments and refunds." />

      <Card className="gap-0 py-0">
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[1fr_180px_150px_150px]">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search sale number, customer or note…"
              className="pl-9"
              aria-label="Search sales"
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
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="VOIDED">Voided</SelectItem>
              <SelectItem value="PARTIALLY_REFUNDED">Partially refunded</SelectItem>
              <SelectItem value="REFUNDED">Refunded</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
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
            <TableSkeleton rows={6} columns={7} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load sales"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : sales.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={ReceiptText}
              title="No sales found"
              description="Completed POS sales will appear here."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sale</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Cashier</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="font-mono text-xs">{sale.saleNumber}</TableCell>
                    <TableCell>{formatDateTime(sale.soldAt ?? sale.createdAt)}</TableCell>
                    <TableCell>{sale.customer?.name ?? 'Walk-in'}</TableCell>
                    <TableCell>{sale.cashier?.name ?? '—'}</TableCell>
                    <TableCell>
                      <StatusBadge status={sale.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(sale.totalAmount)}</TableCell>
                    <TableCell className="text-right">{formatAmount(sale.paidAmount)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${sale.saleNumber}`}
                          >
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem asChild>
                            <Link to="/dashboard/sales/$saleId" params={{ saleId: sale.id }}>
                              <Eye />
                              View sale
                            </Link>
                          </DropdownMenuItem>
                          {canReceipt ? (
                            <DropdownMenuItem onClick={() => setReceiptSaleId(sale.id)}>
                              <Printer />
                              View receipt
                            </DropdownMenuItem>
                          ) : null}
                          {sale.status === 'COMPLETED' && canVoid ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => {
                                  setVoidTarget(sale);
                                  setVoidReason('');
                                }}
                              >
                                <Undo2 />
                                Void sale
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

      <ReceiptDialog
        saleId={receiptSaleId}
        open={receiptSaleId !== null}
        onOpenChange={(open) => {
          if (!open) setReceiptSaleId(null);
        }}
      />

      <Dialog
        open={voidTarget !== null}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Void sale</DialogTitle>
            <DialogDescription>
              {voidTarget?.saleNumber} will be voided and stock restored. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="void-reason">Reason</Label>
            <Input
              id="void-reason"
              value={voidReason}
              onChange={(event) => setVoidReason(event.target.value)}
              placeholder="Customer canceled, wrong order…"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => voidMutation.mutate()}
              disabled={voidMutation.isPending}
            >
              Void sale
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
