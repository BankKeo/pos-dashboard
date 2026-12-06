import { createFileRoute } from '@tanstack/react-router';

import { StockMovementsPage } from '@/features/stock-movements';

export const Route = createFileRoute('/dashboard/inventory/movements')({
  component: StockMovementsPage,
});
