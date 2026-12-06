import { createFileRoute } from '@tanstack/react-router';

import { RegistersPage } from '@/features/registers';

export const Route = createFileRoute('/dashboard/registers')({
  component: RegistersPage,
});
