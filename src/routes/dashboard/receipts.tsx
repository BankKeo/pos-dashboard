import { createFileRoute } from '@tanstack/react-router';

import { ReceiptsPage } from '@/features/receipts';

export const Route = createFileRoute('/dashboard/receipts')({
  component: ReceiptsPage,
});
