import { createFileRoute } from '@tanstack/react-router';

import { PurchaseOrdersPage } from '@/features/purchase-orders';

export const Route = createFileRoute('/dashboard/inventory/purchase-orders')({
  component: PurchaseOrdersPage,
});
