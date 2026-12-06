import { createFileRoute } from '@tanstack/react-router';

import { CashTransactionsPage } from '@/features/cash-transactions';

export const Route = createFileRoute('/dashboard/finance/cash-transactions')({
  component: CashTransactionsPage,
});
