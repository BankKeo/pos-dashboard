import { createFileRoute } from '@tanstack/react-router';

import { ExpensesPage } from '@/features/expenses';

export const Route = createFileRoute('/dashboard/finance/expenses')({
  component: ExpensesPage,
});
