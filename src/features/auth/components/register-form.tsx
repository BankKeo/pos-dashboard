import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { Spinner } from '@/components/shared/loading';
import { PasswordInput } from '@/components/shared/password-input';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useRegister } from '@/features/auth/hooks/use-auth';
import { registerSchema, type RegisterFormValues } from '@/features/auth/schemas/auth-schemas';
import { applyApiFieldErrors, getApiErrorMessage } from '@/lib/api-error';

export function RegisterForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const register = useRegister();
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);

    try {
      await register.mutateAsync({
        name: values.name,
        username: values.username,
        email: values.email,
        password: values.password,
      });
      toast.success('Account created', {
        description: 'Welcome to the Coffee POS admin console.',
      });
      await navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      const hasFieldErrors = applyApiFieldErrors(error, form.setError);

      if (!hasFieldErrors) {
        setFormError(getApiErrorMessage(error, 'Unable to create your account.'));
      }
    }
  };

  return (
    <Card className="gap-6 shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl">Create an account</CardTitle>
        <CardDescription>
          Register a staff account. An administrator can adjust roles later.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Could not create account</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input autoComplete="name" placeholder="Aisha Rahman" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input autoComplete="username" placeholder="aisha.rahman" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                      autoComplete="new-password"
                      placeholder="At least 12 characters"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Use at least 12 characters.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? <Spinner /> : null}
              Create account
              {!form.formState.isSubmitting ? <ArrowRight /> : null}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="text-muted-foreground justify-center border-t pt-6 text-sm">
        <span>
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
