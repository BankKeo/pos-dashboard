import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, Eye, Search } from 'lucide-react';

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
import { createResourceApi } from '@/lib/resource-api';
import { formatDateTime, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type StockMovement = Required<Schema<'StockMovement'>>;
type Warehouse = Required<Schema<'Warehouse'>>;
type Product = Required<Schema<'Product'>>;

const api = createResourceApi<StockMovement>('/stock-movements');
const warehouseApi = createResourceApi<Warehouse>('/warehouses');
const productApi = createResourceApi<Product>('/products');

const MOVEMENT_TYPES = [
  'PURCHASE',
  'SALE',
  'SALE_RETURN',
  'PURCHASE_RETURN',
  'TRANSFER_IN',
  'TRANSFER_OUT',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
  'OPENING_STOCK',
  'STOCK_COUNT',
].map((type) => ({ label: type.replaceAll('_', ' '), value: type }));

export function StockMovementsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detail, setDetail] = useState<StockMovement | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('stock_movements.view') ?? false;

  const warehousesQuery = useQuery({
    queryKey: ['warehouses', 'options', selectedStoreId],
    queryFn: ({ signal }) =>
      warehouseApi.list(
        {
          page: 1,
          limit: 100,
          sortBy: 'name',
          sortOrder: 'asc',
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled: canView,
  });

  const productsQuery = useQuery({
    queryKey: ['products', 'options', 'movements'],
    queryFn: ({ signal }) =>
      productApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
    enabled: canView,
  });

  const warehouseOptions = useMemo(
    () =>
      (warehousesQuery.data?.data ?? []).map((warehouse) => ({
        label: warehouse.name,
        value: warehouse.id,
      })),
    [warehousesQuery.data],
  );
  const productOptions = useMemo(
    () =>
      (productsQuery.data?.data ?? []).map((product) => ({
        label: `${product.name} (${product.sku})`,
        value: product.id,
      })),
    [productsQuery.data],
  );

  const query = useQuery({
    queryKey: [
      'stock-movements',
      page,
      limit,
      debouncedSearch,
      type,
      warehouseId,
      productId,
      from,
      to,
    ],
    queryFn: ({ signal }) =>
      api.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          search: debouncedSearch.trim() || undefined,
          type: type || undefined,
          warehouseId: warehouseId || undefined,
          productId: productId || undefined,
          createdFrom: from || undefined,
          createdTo: to || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const movements = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock movements"
        description="Immutable history of every stock change across warehouses."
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
              placeholder="Search movements…"
              className="pl-9"
              aria-label="Search stock movements"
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
              <SelectValue placeholder="Movement type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All movement types</SelectItem>
              {MOVEMENT_TYPES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={warehouseId || 'all'}
            onValueChange={(value) => {
              setWarehouseId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by warehouse">
              <SelectValue placeholder="Warehouse" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All warehouses</SelectItem>
              {warehouseOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={productId || 'all'}
            onValueChange={(value) => {
              setProductId(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by product">
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All products</SelectItem>
              {productOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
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
              title="Could not load stock movements"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : movements.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={ArrowLeftRight}
              title="No stock movements found"
              description="Stock changes from sales, receipts, transfers and adjustments appear here."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">After</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(movement.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{movement.product.name}</p>
                        <p className="text-muted-foreground font-mono text-xs">
                          {movement.product.sku}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{movement.warehouse.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{movement.type.replaceAll('_', ' ')}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {Number(movement.quantity) > 0 ? '+' : ''}
                      {formatQuantity(movement.quantity)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatQuantity(movement.afterQuantity)}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[180px] truncate text-xs">
                      {movement.referenceType ?? '—'}
                      {movement.referenceId ? ` · ${movement.referenceId}` : ''}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View movement details"
                        onClick={() => setDetail(movement)}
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

      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Stock movement</DialogTitle>
            <DialogDescription>
              {detail ? `${detail.product.name} · ${detail.type}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Warehouse</p>
                <p>{detail.warehouse.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Recorded by</p>
                <p>{detail.user?.name ?? 'System'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Before</p>
                <p>{formatQuantity(detail.beforeQuantity)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">After</p>
                <p>{formatQuantity(detail.afterQuantity)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Change</p>
                <p>{formatQuantity(detail.quantity)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Date</p>
                <p>{formatDateTime(detail.createdAt)}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground text-xs">Reference</p>
                <p className="font-mono text-xs">
                  {detail.referenceType ?? '—'} {detail.referenceId ?? ''}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground text-xs">Note</p>
                <p>{detail.note || '—'}</p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
