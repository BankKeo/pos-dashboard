import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { PasswordInput } from '@/components/shared/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { applyApiFieldErrors, getApiErrorMessage } from '@/lib/api-error';
import { useResetUserPassword } from '../hooks/use-users';
import { resetUserPasswordSchema, type ResetUserPasswordFormValues } from '../schemas/user-schemas';
import type { User } from '../types/user';

interface ResetPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
}

export function ResetPasswordDialog({ open, onOpenChange, user }: ResetPasswordDialogProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const resetPassword = useResetUserPassword();

  const form = useForm<ResetUserPasswordFormValues>({
    resolver: zodResolver(resetUserPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (resetPassword.isPending) {
      return;
    }

    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset();
      setFormError(null);
    }
  };

  const onSubmit = async (values: ResetUserPasswordFormValues) => {
    if (!user) {
      return;
    }

    setFormError(null);

    try {
      await resetPassword.mutateAsync({
        userId: user.id,
        newPassword: values.newPassword,
      });
      toast.success('Password reset', {
        description: `${user.name} must sign in again with the new password.`,
      });
      handleOpenChange(false);
    } catch (error) {
      if (!applyApiFieldErrors(error, form.setError)) {
        setFormError(getApiErrorMessage(error, 'Unable to reset this password.'));
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Set a new temporary password for {user?.name ?? 'this user'}. All of their sessions will
            be signed out.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {formError ? (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="bg-muted/40 flex items-start gap-3 rounded-lg border border-dashed p-3">
              <KeyRound className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              <p className="text-muted-foreground text-sm">
                Share the new password securely. The user can change it after signing in.
              </p>
            </div>

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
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
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="Repeat the new password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={resetPassword.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={resetPassword.isPending || !user}>
                {resetPassword.isPending ? <Loader2 className="animate-spin" /> : null}
                Reset password
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
