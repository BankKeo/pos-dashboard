import { createFileRoute } from '@tanstack/react-router';

import { RolesPage } from '@/features/roles';

export const Route = createFileRoute('/dashboard/roles')({
  component: RolesPage,
});
