import { createFileRoute, redirect } from '@tanstack/react-router';

import { DashboardLayout } from '@/components/layouts/dashboard-layout';
import { SelectedStoreProvider } from '@/features/stores/selected-store-context';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ context }) => {
    if (!context.auth.hasToken()) {
      throw redirect({ to: '/login' });
    }
  },
  component: DashboardRoute,
});

function DashboardRoute() {
  return (
    <SelectedStoreProvider>
      <DashboardLayout />
    </SelectedStoreProvider>
  );
}
