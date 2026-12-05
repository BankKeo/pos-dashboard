import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthLayout } from '@/components/layouts/auth-layout';
import { LoginForm } from '@/features/auth/components/login-form';

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    if (context.auth.hasToken()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: LoginRoute,
});

function LoginRoute() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
