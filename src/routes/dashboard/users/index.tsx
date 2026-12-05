import { createFileRoute } from '@tanstack/react-router';

import { UsersPage } from '@/features/users/components/users-page';
import { validateUsersSearch } from '@/features/users/schemas/user-schemas';

export const Route = createFileRoute('/dashboard/users/')({
  validateSearch: validateUsersSearch,
  component: UsersRoute,
});

function UsersRoute() {
  const search = Route.useSearch();

  return <UsersPage search={search} />;
}
