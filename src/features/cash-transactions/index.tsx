import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Eye, Loader2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ListPagination } from '@/components/shared/list-pagination';
import { TableSkeleton } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Badge } from '@/components/ui/badge';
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
import { useRegisterOptions } from '@/hooks/use-resource-options';
import { getApiErrorMessage } from '@/lib/api-error';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type CashTransaction = Required<Schema<'CashTransaction'>> & {
  store?: { id: string; name: string; code: string } | null;
  register?: { id: string; name: string; code: string } | null;
  createdByUser?: { id: string; name: string; username: string } | null;
};

const api = createResourceApi<CashTransaction>('/cash-transactions');

export function CashTransactionsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<CashTransaction | null>(null);
  const [form, setForm] = useState({
    type: 'CASH_IN',
    amount: '',
    reason: '',
    note: '',
    registerId: '',
  });
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const canView = user?.permissions.includes('cash_transactions.view') ?? false;
  const canCreate = user?.permissions.includes('cash_transactions.create') ?? false;
  const registers = useRegisterOptions(selectedStoreId, canCreate);

  const query = useQuery({
    queryKey: [
      'cash-transactions',
      page,
      limit,
      debouncedSearch,
      type,
      from,
      to,
      selectedStoreId,
    ],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          type: type || undefined,
          storeId: selectedStoreId || undefined,
          createdFrom: from || undefined,
          createdTo: to || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStoreId) throw new Error('Select a store first');
      if (!form.amount || !form.reason.trim()) {
        throw new Error('Amount and reason are required');
      }

      await api.create({
        storeId: selectedStoreId,
        registerId: form.registerId || undefined,
        type: form.type,
        amount: form.amount,
        reason: form.reason,
        note: form.note || undefined,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cash-transactions'] });
      toast.success('Cash transaction recorded');
      setCreateOpen(false);
      setForm({ type: 'CASH_IN', amount: '', reason: '', note: '', registerId: '' });
    },
    onError: (error) => {
      toast.error('Could not record cash transaction', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const transactions = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cash transactions"
        description="Record cash in and cash out movements for the selected store."
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              New cash transaction
            </Button>
          ) : undefined
        }
      />

      <Card className="gap-0 py-0">
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[1fr_160px_150px_150px]">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search cash transactions…"
              className="pl-9"
              aria-label="Search cash transactions"
            />
          </div>
          <Select
            value={type || 'all'}
            onValueChange={(value) => {
              setType(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by type">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="CASH_IN">Cash in</SelectItem>
              <SelectItem value="CASH_OUT">Cash out</SelectItem>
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
              title="Could not load cash transactions"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : transactions.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Banknote}
              title="No cash transactions"
              description="Record cash in and cash out movements for this store."
              action={
                canCreate ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus />
                    New cash transaction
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
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Register</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-mono text-xs">
                      {transaction.transactionNumber}
                    </TableCell>
                    <TableCell>{formatDateTime(transaction.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant={transaction.type === 'CASH_IN' ? 'success' : 'warning'}>
                        {transaction.type === 'CASH_IN' ? 'Cash in' : 'Cash out'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(transaction.amount)}</TableCell>
                    <TableCell className="max-w-[240px] truncate">{transaction.reason}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {transaction.register?.code ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View cash transaction"
                        onClick={() => setDetail(transaction)}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New cash transaction</DialogTitle>
            <DialogDescription>
              Recorded against the store selected in the header. Choose a register if it applies.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(value) => setForm((current) => ({ ...current, type: value }))}
              >
                <SelectTrigger aria-label="Type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH_IN">Cash in</SelectItem>
                  <SelectItem value="CASH_OUT">Cash out</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Register (optional)</Label>
              <Select
                value={form.registerId || 'none'}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    registerId: value === 'none' ? '' : value,
                  }))
                }
              >
                <SelectTrigger aria-label="Register">
                  <SelectValue placeholder="No register" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No register</SelectItem>
                  {registers.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cash-amount">Amount</Label>
              <Input
                id="cash-amount"
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, amount: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cash-reason">Reason</Label>
              <Input
                id="cash-reason"
                value={form.reason}
                onChange={(event) =>
                  setForm((current) => ({ ...current, reason: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cash-note">Note</Label>
              <Textarea
                id="cash-note"
                value={form.note}
                onChange={(event) =>
                  setForm((current) => ({ ...current, note: event.target.value }))
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Record transaction
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{detail?.transactionNumber ?? 'Cash transaction'}</DialogTitle>
            <DialogDescription>
              {detail?.type === 'CASH_IN' ? 'Cash in' : 'Cash out'}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Amount</p>
                <p>{formatAmount(detail.amount)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Date</p>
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
              <div>
                <p className="text-muted-foreground text-xs">Store</p>
                <p>{detail.store?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Register</p>
                <p className="font-mono text-xs">{detail.register?.code ?? '—'}</p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
