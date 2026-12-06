import { createFileRoute } from '@tanstack/react-router';

import { ShiftsPage } from '@/features/shifts';

export const Route = createFileRoute('/dashboard/shifts')({
  component: ShiftsPage,
});
