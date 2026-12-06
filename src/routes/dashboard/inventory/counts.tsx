import { createFileRoute } from '@tanstack/react-router';

import { StockCountsPage } from '@/features/stock-counts';

export const Route = createFileRoute('/dashboard/inventory/counts')({
  component: StockCountsPage,
});
