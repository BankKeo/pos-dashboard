import { createFileRoute } from '@tanstack/react-router';

import { ExpenseCategoriesPage } from '@/features/expense-categories';

export const Route = createFileRoute('/dashboard/finance/expense-categories')({
  component: ExpenseCategoriesPage,
});
