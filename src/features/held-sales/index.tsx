import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Eye, Pause, Play, Search, X } from 'lucide-react';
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
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { api as http } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatDateTime, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type HeldSaleRow = Omit<Required<Schema<'HeldSale'>>, 'items'> & {
  store?: { id: string; name: string; code: string } | null;
  register?: { id: string; name: string; code: string } | null;
  cashier?: { id: string; name: string; username: string } | null;
  customer?: { id: string; name: string; code: string; phone?: string | null } | null;
  items: Array<{
    productId: string;
    quantity: string;
    discountCode?: string;
    discountAmount?: string;
    productName?: string;
  }>;
};

const api = createResourceApi<HeldSaleRow>('/held-sales');

export function HeldSalesPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState<HeldSaleRow | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('sales.view') ?? false;
  const canCreate = user?.permissions.includes('sales.create') ?? false;

  const query = useQuery({
    queryKey: ['held-sales', page, limit, debouncedSearch, status, selectedStoreId],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'resume' | 'cancel' }) => {
      await http.post(`/held-sales/${id}/${action}`);
      return action;
    },
    onSuccess: async (action, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['held-sales'] });
      if (action === 'resume') {
        toast.success('Held sale resumed');
        await navigate({ to: '/dashboard/pos', search: { heldSaleId: variables.id } });
      } else {
        toast.success('Held sale cancelled');
      }
    },
    onError: (error) => {
      toast.error('Could not update held sale', { description: getApiErrorMessage(error) });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const heldSales = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Held sales"
        description="Resume or cancel carts that were parked at the register."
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
              placeholder="Search held sales…"
              className="pl-9"
              aria-label="Search held sales"
            />
          </div>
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
              <SelectItem value="ON_HOLD">On hold</SelectItem>
              <SelectItem value="RESUMED">Resumed</SelectItem>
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
              title="Could not load held sales"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : heldSales.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Pause}
              title="No held sales"
              description="Park a cart from the POS to continue it later."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Register</TableHead>
                  <TableHead>Cashier</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {heldSales.map((held) => (
                  <TableRow key={held.id}>
                    <TableCell>{formatDateTime(held.createdAt)}</TableCell>
                    <TableCell>{held.register?.name ?? '—'}</TableCell>
                    <TableCell>{held.cashier?.name ?? '—'}</TableCell>
                    <TableCell>{held.customer?.name ?? 'Walk-in'}</TableCell>
                    <TableCell>
                      <StatusBadge status={held.status} />
                    </TableCell>
                    <TableCell className="text-right">{held.items.length}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label="Held sale actions">
                            <Eye />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setDetail(held)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {held.status === 'ON_HOLD' && canCreate ? (
                            <DropdownMenuItem
                              onClick={() =>
                                actionMutation.mutate({ id: held.id, action: 'resume' })
                              }
                            >
                              <Play />
                              Resume in POS
                            </DropdownMenuItem>
                          ) : null}
                          {held.status === 'ON_HOLD' && canCreate ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  actionMutation.mutate({ id: held.id, action: 'cancel' })
                                }
                              >
                                <X />
                                Cancel held sale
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

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Held sale</DialogTitle>
            <DialogDescription>
              {detail?.register?.name} · {detail?.customer?.name ?? 'Walk-in'}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <StatusBadge status={detail.status} />
                <span className="text-muted-foreground text-xs">
                  {formatDateTime(detail.createdAt)}
                </span>
              </div>
              <p>{detail.note || 'No note'}</p>
              <div className="space-y-2">
                {detail.items.map((item, index) => (
                  <div key={`${item.productId}-${index}`} className="rounded-md border p-2">
                    <p className="font-medium">{item.productName ?? item.productId}</p>
                    <p className="text-muted-foreground text-xs">
                      Qty {formatQuantity(item.quantity)}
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
