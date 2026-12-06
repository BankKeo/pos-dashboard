import { createFileRoute } from '@tanstack/react-router';

import { TaxesPage } from '@/features/taxes';

export const Route = createFileRoute('/dashboard/catalog/taxes')({
  component: TaxesPage,
});
