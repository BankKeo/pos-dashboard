import { createFileRoute } from '@tanstack/react-router';

import { ProductsPage } from '@/features/products';

export const Route = createFileRoute('/dashboard/catalog/products')({
  component: ProductsPage,
});
