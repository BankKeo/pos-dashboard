import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { AlertCircle, ArrowRight, KeyRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { isMockApi } from '@/app/config/env';
import { PasswordInput } from '@/components/shared/password-input';
import { Spinner } from '@/components/shared/loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/hooks/use-auth';
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas/auth-schemas';
import { getApiErrorMessage } from '@/lib/api-error';
import { DEMO_CREDENTIALS } from '@/lib/constants';

export function LoginForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const login = useLogin();
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const fillDemoCredentials = () => {
    form.setValue('email', DEMO_CREDENTIALS.email, { shouldValidate: true });
    form.setValue('password', DEMO_CREDENTIALS.password, { shouldValidate: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);

    try {
      await login.mutateAsync(values);
      toast.success('Welcome back', { description: 'You are signed in to the admin console.' });
      await navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to sign in with those credentials.'));
    }
  };

  return (
    <Card className="gap-6 shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription>Sign in to manage your team and store access.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Could not sign in</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="you@coffee-pos.local"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? <Spinner /> : null}
              Sign in
              {!form.formState.isSubmitting ? <ArrowRight /> : null}
            </Button>
          </form>
        </Form>

        {isMockApi ? (
          <div className="bg-muted/40 rounded-lg border border-dashed p-3">
            <div className="flex items-start gap-2.5">
              <KeyRound
                className="text-muted-foreground mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Demo access</p>
                  <p className="text-muted-foreground font-mono text-xs wrap-break-word">
                    {DEMO_CREDENTIALS.email}
                  </p>
                  <p className="text-muted-foreground font-mono text-xs wrap-break-word">
                    {DEMO_CREDENTIALS.password}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={fillDemoCredentials}>
                  Use demo credentials
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
      <CardFooter className="text-muted-foreground justify-center border-t pt-6 text-sm">
        {isMockApi ? (
          <span>
            New to the team?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Create an account
            </Link>
          </span>
        ) : (
          <span>Need access? Ask your store administrator to create your account.</span>
        )}
      </CardFooter>
    </Card>
  );
}
