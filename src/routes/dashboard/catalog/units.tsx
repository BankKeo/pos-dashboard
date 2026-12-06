import { createFileRoute } from '@tanstack/react-router';

import { UnitsPage } from '@/features/units';

export const Route = createFileRoute('/dashboard/catalog/units')({
  component: UnitsPage,
});
