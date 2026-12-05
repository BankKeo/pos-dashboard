import { z } from 'zod';

import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS, USER_SORT_FIELDS } from '@/lib/constants';
import { emailField, passwordField, usernameField } from '@/features/auth/schemas/auth-schemas';

export function createUserFormSchema(mode: 'create' | 'update') {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(150, 'Name must be at most 150 characters'),
      username: usernameField,
      email: emailField,
      phone: z.string().trim().max(30, 'Phone must be at most 30 characters').optional(),
      password: mode === 'create' ? passwordField : z.string().optional(),
      roleIds: z.array(z.string()).min(1, 'Select at least one role'),
      storeIds: z.array(z.string()),
      defaultStoreId: z.string().optional(),
      isActive: z.boolean(),
    })
    .superRefine((values, context) => {
      if (values.defaultStoreId && !values.storeIds.includes(values.defaultStoreId)) {
        context.addIssue({
          code: 'custom',
          path: ['defaultStoreId'],
          message: 'The default store must be one of the assigned stores',
        });
      }
    });
}

export type UserFormValues = z.infer<ReturnType<typeof createUserFormSchema>>;

export const resetUserPasswordSchema = z
  .object({
    newPassword: passwordField,
    confirmPassword: z.string().min(1, 'Confirm the new password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type ResetUserPasswordFormValues = z.infer<typeof resetUserPasswordSchema>;

const pageSizeValues = PAGE_SIZE_OPTIONS as unknown as readonly number[];

export const usersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce
    .number()
    .int()
    .refine((value) => pageSizeValues.includes(value))
    .catch(DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(200).optional().catch(undefined),
  status: z.enum(['active', 'inactive']).optional().catch(undefined),
  roleId: z.string().optional().catch(undefined),
  storeId: z.string().optional().catch(undefined),
  sortBy: z.enum(USER_SORT_FIELDS).catch('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).catch('desc'),
});

export type UsersSearch = z.infer<typeof usersSearchSchema>;

export const DEFAULT_USERS_SEARCH: UsersSearch = {
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export function validateUsersSearch(search: Record<string, unknown>): UsersSearch {
  const result = usersSearchSchema.safeParse(search);

  return result.success ? result.data : usersSearchSchema.parse({});
}
