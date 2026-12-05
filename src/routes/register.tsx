import { createFileRoute, redirect } from '@tanstack/react-router';

import { isMockApi } from '@/app/config/env';
import { AuthLayout } from '@/components/layouts/auth-layout';
import { RegisterForm } from '@/features/auth/components/register-form';

export const Route = createFileRoute('/register')({
  beforeLoad: ({ context }) => {
    if (context.auth.hasToken()) {
      throw redirect({ to: '/dashboard' });
    }

    if (!isMockApi) {
      throw redirect({ to: '/login' });
    }
  },
  component: RegisterRoute,
});

function RegisterRoute() {
  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  );
}
