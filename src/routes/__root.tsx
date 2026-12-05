import {
  createRootRouteWithContext,
  Link,
  Outlet,
  type ErrorComponentProps,
} from '@tanstack/react-router';

import { AppLayout } from '@/components/layouts/app-layout';
import { ErrorState } from '@/components/shared/error-state';
import { Button } from '@/components/ui/button';
import type { RouterContext } from '@/app/router/context';

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: RootErrorComponent,
});

function RootComponent() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

function NotFoundComponent() {
  return (
    <AppLayout>
      <div className="flex min-h-svh items-center justify-center p-6">
        <ErrorState
          title="Page not found"
          message="The page you are looking for does not exist or has been moved."
          action={
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          }
        />
      </div>
    </AppLayout>
  );
}

function RootErrorComponent({ error, reset }: ErrorComponentProps) {
  return (
    <AppLayout>
      <div className="flex min-h-svh items-center justify-center p-6">
        <ErrorState
          title="Something went wrong"
          message={
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred while rendering this page.'
          }
          onRetry={reset}
          action={
            <Button variant="outline" asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          }
        />
      </div>
    </AppLayout>
  );
}
