import { createFileRoute, redirect } from '@tanstack/react-router';

import { DashboardLayout } from '@/components/layouts/dashboard-layout';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ context }) => {
    if (!context.auth.hasToken()) {
      throw redirect({ to: '/login' });
    }
  },
  component: DashboardLayout,
});
