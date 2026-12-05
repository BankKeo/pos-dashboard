import { createRouter } from '@tanstack/react-router';

import { ErrorState } from '@/components/shared/error-state';
import { FullPageLoader } from '@/components/shared/loading';
import { authStore } from '@/features/auth/auth-store';
import { queryClient } from '@/lib/query-client';
import { routeTree } from './routeTree.gen';
import type { RouterContext } from './context';

export const router = createRouter({
  routeTree,
  context: {
    queryClient,
    auth: authStore,
  } satisfies RouterContext,
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  defaultPendingComponent: () => <FullPageLoader label="Loading page…" />,
  defaultPendingMinMs: 200,
  defaultErrorComponent: ({ error, reset }) => (
    <ErrorState
      fullPage
      title="Page error"
      message={error instanceof Error ? error.message : 'An unexpected error occurred.'}
      onRetry={reset}
    />
  ),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
