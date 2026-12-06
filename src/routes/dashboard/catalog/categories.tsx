import { createFileRoute } from '@tanstack/react-router';

import { CategoriesPage } from '@/features/categories';

export const Route = createFileRoute('/dashboard/catalog/categories')({
  component: CategoriesPage,
});
