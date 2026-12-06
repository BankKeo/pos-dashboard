import { createFileRoute } from '@tanstack/react-router';

import { WarehousesPage } from '@/features/warehouses';

export const Route = createFileRoute('/dashboard/inventory/warehouses')({
  component: WarehousesPage,
});
