import { createFileRoute } from '@tanstack/react-router';

import { CustomersPage } from '@/features/customers';

export const Route = createFileRoute('/dashboard/customers')({
  component: CustomersPage,
});
