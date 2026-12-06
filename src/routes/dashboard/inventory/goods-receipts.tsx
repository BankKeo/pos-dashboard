import { createFileRoute } from '@tanstack/react-router';

import { GoodsReceiptsPage } from '@/features/goods-receipts';

export const Route = createFileRoute('/dashboard/inventory/goods-receipts')({
  component: GoodsReceiptsPage,
});
