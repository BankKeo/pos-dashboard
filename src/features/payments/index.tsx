import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { CreditCard, Eye, Search } from 'lucide-react';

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
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Payment = Required<Schema<'Payment'>>;

const api = createResourceApi<Payment>('/payments');

const METHODS = ['CASH', 'CARD', 'BANK_TRANSFER', 'QR_PAYMENT', 'OTHER'].map((method) => ({
  label: method.replaceAll('_', ' '),
  value: method,
}));

const STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'].map(
  (status) => ({ label: status.replaceAll('_', ' '), value: status }),
);

export function PaymentsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detail, setDetail] = useState<Payment | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('payments.view') ?? false;

  const query = useQuery({
    queryKey: ['payments', page, limit, debouncedSearch, method, status, from, to],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          method: method || undefined,
          status: status || undefined,
          paidFrom: from || undefined,
          paidTo: to || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const payments = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Review payment history for completed and refunded sales."
      />

      <Card className="gap-0 py-0">
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search payment number…"
              className="pl-9"
              aria-label="Search payments"
            />
          </div>
          <Select
            value={method || 'all'}
            onValueChange={(value) => {
              setMethod(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by method">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All methods</SelectItem>
              {METHODS.map((option) => (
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
            <SelectTrigger aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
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
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load payments"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : payments.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={CreditCard}
              title="No payments found"
              description="Payments appear here after sales are completed."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Refunded</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-xs">{payment.paymentNumber}</TableCell>
                    <TableCell>{formatDateTime(payment.paidAt ?? payment.createdAt)}</TableCell>
                    <TableCell>{payment.method.replaceAll('_', ' ')}</TableCell>
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(payment.amount)}</TableCell>
                    <TableCell className="text-right">
                      {formatAmount(payment.refundedAmount)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View payment"
                        onClick={() => setDetail(payment)}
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

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{detail?.paymentNumber ?? 'Payment'}</DialogTitle>
            <DialogDescription>Payment details</DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Amount</p>
                <p>{formatAmount(detail.amount)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <StatusBadge status={detail.status} />
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Method</p>
                <p>{detail.method.replaceAll('_', ' ')}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Paid at</p>
                <p>{formatDateTime(detail.paidAt ?? detail.createdAt)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Reference</p>
                <p>{detail.referenceNumber || '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Refunded</p>
                <p>{formatAmount(detail.refundedAmount)}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground text-xs">Sale ID</p>
                <p className="font-mono text-xs">{detail.saleId}</p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
