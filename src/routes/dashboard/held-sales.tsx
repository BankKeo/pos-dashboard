import { createFileRoute } from '@tanstack/react-router';

import { HeldSalesPage } from '@/features/held-sales';

export const Route = createFileRoute('/dashboard/held-sales')({
  component: HeldSalesPage,
});
