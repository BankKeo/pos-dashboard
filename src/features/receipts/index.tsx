import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Printer, Search } from 'lucide-react';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ListPagination } from '@/components/shared/list-pagination';
import { TableSkeleton } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';
import { ReceiptDialog } from './components/receipt-dialog';

type Sale = Required<Schema<'Sale'>> & {
  cashier?: { id: string; name: string } | null;
  customer?: { id: string; name: string; code: string } | null;
};

const salesApi = createResourceApi<Sale>('/sales');

export function ReceiptsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('receipts.view') ?? false;

  const query = useQuery({
    queryKey: ['receipts', 'sales', page, limit, debouncedSearch, selectedStoreId],
    queryFn: ({ signal }) =>
      salesApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          sortBy: 'soldAt',
          search: debouncedSearch.trim() || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const sales = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Receipts" description="Open and print receipts for completed sales." />

      <Card className="gap-0 py-0">
        <div className="p-4">
          <div className="relative w-full lg:max-w-sm">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search sale number or customer…"
              className="pl-9"
              aria-label="Search receipts"
            />
          </div>
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={5} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load receipts"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : sales.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Printer}
              title="No receipts available"
              description="Completed sales will appear here with printable receipts."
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
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Receipt</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="font-mono text-xs">{sale.saleNumber}</TableCell>
                    <TableCell>{formatDateTime(sale.soldAt ?? sale.createdAt)}</TableCell>
                    <TableCell>{sale.customer?.name ?? 'Walk-in'}</TableCell>
                    <TableCell>
                      <StatusBadge status={sale.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(sale.totalAmount)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`View receipt for ${sale.saleNumber}`}
                        onClick={() => setReceiptSaleId(sale.id)}
                      >
                        <Printer />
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

      <ReceiptDialog
        saleId={receiptSaleId}
        open={receiptSaleId !== null}
        onOpenChange={(open) => {
          if (!open) setReceiptSaleId(null);
        }}
      />
    </div>
  );
}
