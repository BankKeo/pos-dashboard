import { createFileRoute } from '@tanstack/react-router';

import { StockAdjustmentsPage } from '@/features/stock-adjustments';

export const Route = createFileRoute('/dashboard/inventory/adjustments')({
  component: StockAdjustmentsPage,
});
