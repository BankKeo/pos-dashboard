import { createFileRoute } from '@tanstack/react-router';

import { StockTransfersPage } from '@/features/stock-transfers';

export const Route = createFileRoute('/dashboard/inventory/transfers')({
  component: StockTransfersPage,
});
