import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Boxes, Search } from 'lucide-react';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ListPagination } from '@/components/shared/list-pagination';
import { TableSkeleton } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Card } from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getApiErrorMessage } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatQuantity } from '@/lib/utils';
import type { PaginatedResponse } from '@/types/api';
import type { Schema } from '@/types/api-schema';

type StockRow = Omit<Required<Schema<'Stock'>>, 'product'> & {
  product: Required<Schema<'Product'>> & {
    unit?: { abbreviation: string } | null;
  };
};
type WarehouseRow = Required<Schema<'Warehouse'>>;
type ProductRow = Required<Schema<'Product'>>;

const warehouseApi = createResourceApi<WarehouseRow>('/warehouses');
const productApi = createResourceApi<ProductRow>('/products');

export function InventoryPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const [tab, setTab] = useState<'all' | 'low'>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('inventory.view') ?? false;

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
    queryKey: ['products', 'options', 'inventory'],
    queryFn: ({ signal }) =>
      productApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
    enabled: canView,
  });

  const warehouseOptions = useMemo(
    () =>
      (warehousesQuery.data?.data ?? []).map((warehouse) => ({
        label: `${warehouse.name} (${warehouse.code})`,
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
      'inventory',
      'stock',
      tab,
      page,
      limit,
      debouncedSearch,
      warehouseId,
      productId,
      selectedStoreId,
    ],
    queryFn: ({ signal }) => {
      const params = {
        page,
        limit,
        sortOrder: 'asc' as const,
        sortBy: 'quantity',
        search: debouncedSearch.trim() || undefined,
        warehouseId: warehouseId || undefined,
        productId: productId || undefined,
        storeId: selectedStoreId || undefined,
      };

      if (tab === 'low') {
        return api
          .get<PaginatedResponse<StockRow>>('/inventory/low-stock', { params, signal })
          .then((response) => response.data);
      }

      return api
        .get<PaginatedResponse<StockRow>>('/inventory', { params, signal })
        .then((response) => response.data);
    },
    enabled: canView,
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const stock = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Inventory" description="Review stock balances by product and warehouse." />

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as 'all' | 'low');
          setPage(1);
        }}
      >
        <TabsList>
          <TabsTrigger value="all">All stock</TabsTrigger>
          <TabsTrigger value="low">Low stock</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          <Card className="gap-0 py-0">
            <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search product or warehouse…"
                  className="pl-9"
                  aria-label="Search inventory"
                />
              </div>
              <div className="flex flex-1 flex-wrap gap-2">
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
                  <SelectTrigger className="w-[220px]" aria-label="Filter by product">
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
              </div>
            </div>

            {query.isPending ? (
              <div className="border-t p-4">
                <TableSkeleton rows={6} columns={6} />
              </div>
            ) : query.isError ? (
              <div className="border-t p-4">
                <ErrorState
                  title="Could not load inventory"
                  message={getApiErrorMessage(query.error)}
                  onRetry={() => void query.refetch()}
                />
              </div>
            ) : stock.length === 0 ? (
              <div className="border-t p-4">
                <EmptyState
                  icon={Boxes}
                  title={tab === 'low' ? 'No low-stock items' : 'No stock records found'}
                  description={
                    tab === 'low'
                      ? 'Every tracked product is above the low-stock threshold.'
                      : 'Stock appears after products are received or adjusted.'
                  }
                />
              </div>
            ) : (
              <div className="border-t">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Reserved</TableHead>
                      <TableHead className="text-right">Available</TableHead>
                      <TableHead>Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stock.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{row.product.name}</p>
                            <p className="text-muted-foreground font-mono text-xs">
                              {row.product.sku}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{row.warehouse.name}</TableCell>
                        <TableCell className="text-right">{formatQuantity(row.quantity)}</TableCell>
                        <TableCell className="text-right">
                          {formatQuantity(row.reservedQuantity)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatQuantity(row.availableQuantity)}
                        </TableCell>
                        <TableCell>{row.product.unit?.abbreviation ?? '—'}</TableCell>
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
