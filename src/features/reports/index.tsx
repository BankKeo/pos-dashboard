import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, subMonths } from 'date-fns';
import { BarChart3, RefreshCw } from 'lucide-react';

import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { Spinner } from '@/components/shared/loading';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { getApiErrorMessage } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { formatAmount, formatNumber, formatQuantity } from '@/lib/utils';

interface ReportMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

async function fetchReport<T>(
  path: string,
  params: Record<string, string | number | undefined>,
  signal?: AbortSignal,
): Promise<{ data: T; meta?: ReportMeta }> {
  const { data } = await api.get<{ data: T; meta?: ReportMeta }>(path, { params, signal });
  return data;
}

function metricValue(key: string, value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  if (typeof value === 'number') {
    if (/count|transaction|shift/i.test(key)) {
      return formatNumber(value);
    }
    return formatAmount(value);
  }

  if (typeof value === 'string') {
    if (/count|transaction|shiftcount/i.test(key)) {
      return formatNumber(Number(value));
    }
    if (/quantity/i.test(key)) {
      return formatQuantity(value);
    }
    if (
      /amount|sales|revenue|profit|tax|discount|refund|cost|cogs|expenses|cash|value|difference|net/i.test(
        key,
      ) &&
      Number.isFinite(Number(value))
    ) {
      return formatAmount(value);
    }
    return value;
  }

  return JSON.stringify(value);
}

function summaryEntries(record: Record<string, unknown>) {
  return Object.entries(record).filter(
    ([, value]) => typeof value === 'string' || typeof value === 'number',
  );
}

function ObjectReport({
  path,
  title,
  description,
  params,
}: {
  path: string;
  title: string;
  description: string;
  params: Record<string, string | number | undefined>;
}) {
  const query = useQuery({
    queryKey: ['reports', path, params],
    queryFn: ({ signal }) => fetchReport<Record<string, unknown>>(path, params, signal),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        title={`Could not load ${title}`}
        message={getApiErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const entries = summaryEntries(query.data.data ?? {});

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No data for the selected filters.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {entries.map(([key, value]) => (
              <div key={key} className="rounded-lg border p-4">
                <p className="text-muted-foreground text-xs capitalize">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 text-xl font-semibold">{metricValue(key, value)}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface TableColumn {
  key: string;
  label: string;
  render?: (row: Record<string, unknown>) => string;
}

function ArrayReport({
  path,
  title,
  description,
  params,
  columns,
}: {
  path: string;
  title: string;
  description: string;
  params: Record<string, string | number | undefined>;
  columns: TableColumn[];
}) {
  const query = useQuery({
    queryKey: ['reports', path, params],
    queryFn: ({ signal }) => fetchReport<Array<Record<string, unknown>>>(path, params, signal),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        title={`Could not load ${title}`}
        message={getApiErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const rows = Array.isArray(query.data.data) ? query.data.data : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {rows.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No data for the selected filters.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className="first:pl-6 last:pr-6">
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={String(row.id ?? index)}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className="first:pl-6 last:pr-6">
                      {column.render
                        ? column.render(row)
                        : metricValue(column.key, row[column.key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function StockMovementReport({ params }: { params: Record<string, string | number | undefined> }) {
  const query = useQuery({
    queryKey: ['reports', '/reports/stock-movements', params],
    queryFn: ({ signal }) =>
      fetchReport<{
        byType?: Array<Record<string, unknown>>;
        totals?: Record<string, unknown>;
      }>('/reports/stock-movements', params, signal),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        title="Could not load stock movements report"
        message={getApiErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const totals = query.data.data?.totals ?? {};
  const byType = query.data.data?.byType ?? [];

  return (
    <div className="space-y-4">
      <ObjectReport
        path="/reports/stock-movements"
        title="Stock movement totals"
        description="Totals for the selected period."
        params={params}
      />
      <Card>
        <CardHeader>
          <CardTitle>Movements by type</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Type</TableHead>
                <TableHead className="text-right">Movements</TableHead>
                <TableHead className="pr-6 text-right">Quantity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {byType.map((row, index) => (
                <TableRow key={String(row.type ?? index)}>
                  <TableCell className="pl-6">{String(row.type ?? '—')}</TableCell>
                  <TableCell className="text-right">
                    {formatNumber(Number(row.count ?? 0))}
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    {formatQuantity(row.quantity as string)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="pl-6 font-medium">Totals</TableCell>
                <TableCell className="text-right font-medium">
                  {Object.entries(totals)
                    .map(([key, value]) => `${key}: ${metricValue(key, value)}`)
                    .join(' · ')}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

const PRODUCT_COLUMNS: TableColumn[] = [
  { key: 'productName', label: 'Product' },
  { key: 'sku', label: 'SKU' },
  { key: 'categoryName', label: 'Category' },
  { key: 'quantitySold', label: 'Sold' },
  { key: 'netQuantity', label: 'Net qty' },
  { key: 'netRevenue', label: 'Net revenue' },
  { key: 'grossProfit', label: 'Gross profit' },
];

const CATEGORY_COLUMNS: TableColumn[] = [
  { key: 'categoryName', label: 'Category' },
  { key: 'quantitySold', label: 'Sold' },
  { key: 'netRevenue', label: 'Net revenue' },
  { key: 'cogs', label: 'COGS' },
  { key: 'grossProfit', label: 'Gross profit' },
];

const INVENTORY_COLUMNS: TableColumn[] = [
  {
    key: 'product',
    label: 'Product',
    render: (row) => String((row.product as { name?: string } | undefined)?.name ?? '—'),
  },
  {
    key: 'warehouse',
    label: 'Warehouse',
    render: (row) => String((row.warehouse as { name?: string } | undefined)?.name ?? '—'),
  },
  { key: 'quantity', label: 'Quantity' },
  { key: 'availableQuantity', label: 'Available' },
  { key: 'unitCost', label: 'Unit cost' },
  { key: 'stockValue', label: 'Stock value' },
  {
    key: 'lowStock',
    label: 'Low stock',
    render: (row) => (row.lowStock ? 'Yes' : 'No'),
  },
];

const PAYMENT_COLUMNS: TableColumn[] = [
  { key: 'method', label: 'Method' },
  { key: 'payments', label: 'Payments' },
  { key: 'paymentCount', label: 'Count' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'refundCount', label: 'Refund count' },
  { key: 'net', label: 'Net' },
];

const CASHIER_COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Cashier' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'grossSales', label: 'Gross sales' },
  { key: 'netCash', label: 'Net cash' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'expectedCash', label: 'Expected cash' },
  { key: 'actualCash', label: 'Actual cash' },
  { key: 'cashDifference', label: 'Difference' },
];

const DAILY_SALES_COLUMNS: TableColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'storeName', label: 'Store' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'grossSales', label: 'Gross sales' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'netSales', label: 'Net sales' },
];

const DAILY_SUMMARY_COLUMNS: TableColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'storeName', label: 'Store' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'totalSales', label: 'Total sales' },
  { key: 'netSales', label: 'Net sales' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'netProfit', label: 'Net profit' },
  { key: 'expectedCashBalance', label: 'Expected cash' },
];

export function ReportsPage() {
  const { user } = useAuth();
  const { stores, selectedStoreId } = useSelectedStore();
  const [tab, setTab] = useState('sales');
  const [storeId, setStoreId] = useState(selectedStoreId);
  const [from, setFrom] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const canView = user?.permissions.includes('reports.view') ?? false;
  const canViewProfit = user?.permissions.includes('reports.profit.view') ?? false;

  const params = useMemo(
    () => ({
      storeId: storeId || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [storeId, from, to],
  );

  if (!canView) {
    return <UnauthorizedState />;
  }

  const tabs = [
    { value: 'sales', label: 'Sales' },
    { value: 'products', label: 'Products' },
    { value: 'categories', label: 'Categories' },
    ...(canViewProfit ? [{ value: 'profit', label: 'Profit' }] : []),
    { value: 'inventory', label: 'Inventory' },
    { value: 'stock-movements', label: 'Stock movements' },
    { value: 'payments', label: 'Payments' },
    { value: 'cashiers', label: 'Cashiers' },
    { value: 'refunds', label: 'Refunds' },
    { value: 'daily-sales', label: 'Daily sales' },
    ...(canViewProfit
      ? [
          { value: 'financial-summary', label: 'Financial summary' },
          { value: 'daily-summary', label: 'Daily summary' },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Sales, inventory, cashier and financial reporting with date filters."
        actions={
          <Badge variant="secondary" className="font-normal">
            Source: backend aggregation
          </Badge>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">Store</p>
            <Select
              value={storeId || 'all'}
              onValueChange={(value) => setStoreId(value === 'all' ? '' : value)}
            >
              <SelectTrigger className="w-[200px]" aria-label="Report store">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stores</SelectItem>
                {stores.map((store) => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">From</p>
            <Input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              aria-label="Report from date"
              className="w-[160px]"
            />
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">To</p>
            <Input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              aria-label="Report to date"
              className="w-[160px]"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
              setTo(format(new Date(), 'yyyy-MM-dd'));
            }}
          >
            <RefreshCw />
            This month
          </Button>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex h-auto w-full flex-wrap justify-start">
          {tabs.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="sales" className="mt-4">
          <ObjectReport
            path="/reports/sales"
            title="Sales report"
            description="Gross sales, discounts, taxes, refunds and net sales."
            params={params}
          />
        </TabsContent>
        <TabsContent value="products" className="mt-4">
          <ArrayReport
            path="/reports/products"
            title="Product sales"
            description="Top products by quantity and revenue."
            params={{ ...params, limit: 100 }}
            columns={PRODUCT_COLUMNS}
          />
        </TabsContent>
        <TabsContent value="categories" className="mt-4">
          <ArrayReport
            path="/reports/categories"
            title="Category sales"
            description="Revenue and margin by category."
            params={params}
            columns={CATEGORY_COLUMNS}
          />
        </TabsContent>
        {canViewProfit ? (
          <TabsContent value="profit" className="mt-4">
            <ObjectReport
              path="/reports/profit"
              title="Profit report"
              description="Revenue excluding tax, COGS and gross profit."
              params={params}
            />
          </TabsContent>
        ) : null}
        <TabsContent value="inventory" className="mt-4">
          <ArrayReport
            path="/reports/inventory"
            title="Inventory report"
            description="Stock quantities, values and low-stock items."
            params={{
              storeId: params.storeId,
              page: 1,
              limit: 100,
              sortBy: 'product',
              sortOrder: 'asc',
            }}
            columns={INVENTORY_COLUMNS}
          />
        </TabsContent>
        <TabsContent value="stock-movements" className="mt-4">
          <StockMovementReport params={params} />
        </TabsContent>
        <TabsContent value="payments" className="mt-4">
          <ArrayReport
            path="/reports/payments"
            title="Payment report"
            description="Payment totals and refunds by method."
            params={params}
            columns={PAYMENT_COLUMNS}
          />
        </TabsContent>
        <TabsContent value="cashiers" className="mt-4">
          <ArrayReport
            path="/reports/cashiers"
            title="Cashier report"
            description="Sales and cash reconciliation by cashier."
            params={params}
            columns={CASHIER_COLUMNS}
          />
        </TabsContent>
        <TabsContent value="refunds" className="mt-4">
          <ObjectReport
            path="/reports/refunds"
            title="Refund report"
            description="Refund totals for the selected period."
            params={params}
          />
        </TabsContent>
        <TabsContent value="daily-sales" className="mt-4">
          <ArrayReport
            path="/reports/daily-sales"
            title="Daily sales"
            description="Daily sales and refund totals."
            params={params}
            columns={DAILY_SALES_COLUMNS}
          />
        </TabsContent>
        {canViewProfit ? (
          <>
            <TabsContent value="financial-summary" className="mt-4">
              <ObjectReport
                path="/reports/financial-summary"
                title="Financial summary"
                description="Sales, refunds, COGS, expenses and net profit."
                params={params}
              />
            </TabsContent>
            <TabsContent value="daily-summary" className="mt-4">
              <ArrayReport
                path="/reports/daily-summary"
                title="Daily financial summary"
                description="Daily financial and cash position summary."
                params={params}
                columns={DAILY_SUMMARY_COLUMNS}
              />
            </TabsContent>
          </>
        ) : null}
      </Tabs>

      <p className="text-muted-foreground flex items-center gap-2 text-xs">
        <BarChart3 className="size-3.5" />
        All financial totals are calculated by the backend.
      </p>
    </div>
  );
}
