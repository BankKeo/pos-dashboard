import { createFileRoute } from '@tanstack/react-router';

import { BrandsPage } from '@/features/brands';

export const Route = createFileRoute('/dashboard/catalog/brands')({
  component: BrandsPage,
});
