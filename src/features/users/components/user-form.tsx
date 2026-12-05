import { useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { PasswordInput } from '@/components/shared/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { applyApiFieldErrors, getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { useCreateUser, useRoles, useStores, useUpdateUser } from '../hooks/use-users';
import { createUserFormSchema, type UserFormValues } from '../schemas/user-schemas';
import type { User } from '../types/user';

interface UserFormProps {
  mode: 'create' | 'update';
  user?: User;
  onSuccess: () => void;
  onCancel: () => void;
}

export function UserForm({ mode, user, onSuccess, onCancel }: UserFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const rolesQuery = useRoles();
  const storesQuery = useStores();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const schema = useMemo(() => createUserFormSchema(mode), [mode]);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? '',
      username: user?.username ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      password: '',
      roleIds: user?.roles.map((role) => role.id) ?? [],
      storeIds: user?.stores.map((store) => store.id) ?? [],
      defaultStoreId: user?.defaultStoreId ?? '',
      isActive: user?.isActive ?? true,
    },
  });

  const assignedStoreIds = useWatch({ control: form.control, name: 'storeIds' });
  const assignedStores =
    storesQuery.data?.filter((store) => assignedStoreIds.includes(store.id)) ?? [];
  const isPending = createUser.isPending || updateUser.isPending;

  const onSubmit = async (values: UserFormValues) => {
    setFormError(null);

    const input = {
      name: values.name,
      username: values.username,
      email: values.email,
      phone: values.phone?.trim() ? values.phone.trim() : null,
      roleIds: values.roleIds,
      storeIds: values.storeIds,
      defaultStoreId: values.defaultStoreId ? values.defaultStoreId : null,
      isActive: values.isActive,
    };

    try {
      if (mode === 'create') {
        await createUser.mutateAsync({
          ...input,
          password: values.password ?? '',
        });
        toast.success('User created', { description: `${values.name} can now sign in.` });
      } else {
        if (!user) {
          throw new Error('A user is required for updates.');
        }

        await updateUser.mutateAsync({ userId: user.id, input });
        toast.success('User updated', { description: `${values.name}’s profile was saved.` });
      }

      onSuccess();
    } catch (error) {
      const hasFieldErrors = applyApiFieldErrors<UserFormValues>(error, form.setError);

      if (!hasFieldErrors) {
        setFormError(getApiErrorMessage(error, 'Unable to save this user.'));
      }
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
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
                    placeholder="aisha@coffee-pos.local"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input type="tel" autoComplete="tel" placeholder="+1 (555) 010-0000" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {mode === 'create' ? (
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Temporary password</FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="At least 12 characters"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Share this password securely. The user can change it after signing in.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}

        <FormField
          control={form.control}
          name="roleIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Roles</FormLabel>
              <div className="grid gap-2 sm:grid-cols-2">
                {rolesQuery.data?.map((role) => {
                  const checked = field.value.includes(role.id);

                  return (
                    <label
                      key={role.id}
                      className={cn(
                        'hover:bg-muted/50 flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors',
                        checked && 'border-primary/40 bg-primary/5',
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) =>
                          field.onChange(
                            next === true
                              ? [...field.value, role.id]
                              : field.value.filter((roleId) => roleId !== role.id),
                          )
                        }
                        className="mt-0.5"
                      />
                      <span className="min-w-0 space-y-0.5">
                        <span className="block font-medium">{role.name}</span>
                        <span className="text-muted-foreground block text-xs text-pretty">
                          {role.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {rolesQuery.isPending ? (
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-3.5 animate-spin" />
                  Loading roles…
                </div>
              ) : null}
              {rolesQuery.isError ? (
                <p className="text-destructive text-sm">Could not load roles.</p>
              ) : null}
              <FormDescription>Select at least one role for this account.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="storeIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Store access</FormLabel>
              {storesQuery.isPending ? (
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-3.5 animate-spin" />
                  Loading stores…
                </div>
              ) : null}
              {storesQuery.isError ? (
                <p className="text-destructive text-sm">Could not load stores.</p>
              ) : null}
              {storesQuery.isSuccess && storesQuery.data.length === 0 ? (
                <p className="text-muted-foreground text-sm">No stores are available.</p>
              ) : null}
              <div className="grid gap-2 sm:grid-cols-2">
                {storesQuery.data?.map((store) => {
                  const checked = field.value.includes(store.id);

                  return (
                    <label
                      key={store.id}
                      className={cn(
                        'hover:bg-muted/50 flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors',
                        checked && 'border-primary/40 bg-primary/5',
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          const nextStoreIds =
                            next === true
                              ? [...field.value, store.id]
                              : field.value.filter((storeId) => storeId !== store.id);

                          field.onChange(nextStoreIds);

                          const defaultStoreId = form.getValues('defaultStoreId');

                          if (defaultStoreId && !nextStoreIds.includes(defaultStoreId)) {
                            form.setValue('defaultStoreId', '', { shouldValidate: true });
                          }
                        }}
                        className="mt-0.5"
                      />
                      <span className="min-w-0 space-y-0.5">
                        <span className="block font-medium">{store.name}</span>
                        <span className="text-muted-foreground block text-xs">
                          {store.code}
                          {store.isActive ? '' : ' · inactive'}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <FormDescription>
                Assign one or more stores. Leave empty for no store access.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="defaultStoreId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Default store</FormLabel>
              <Select
                value={field.value || 'none'}
                onValueChange={(value) => field.onChange(value === 'none' ? '' : value)}
                disabled={assignedStores.length === 0}
              >
                <FormControl>
                  <SelectTrigger className="w-full" aria-label="Default store">
                    <SelectValue placeholder="No default store" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">No default store</SelectItem>
                  {assignedStores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name} ({store.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                The default store must be one of the assigned stores.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel>Active account</FormLabel>
                <FormDescription>Inactive users cannot sign in until reactivated.</FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : null}
            {mode === 'create' ? 'Create user' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
