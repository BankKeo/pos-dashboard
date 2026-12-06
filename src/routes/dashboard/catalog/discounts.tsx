import { createFileRoute } from '@tanstack/react-router';

import { DiscountsPage } from '@/features/discounts';

export const Route = createFileRoute('/dashboard/catalog/discounts')({
  component: DiscountsPage,
});
