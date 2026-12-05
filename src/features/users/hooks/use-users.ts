import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys, rolesKeys, usersKeys } from '@/lib/query-keys';
import { usersApi } from '../api/users-api';
import type { CreateUserInput, UpdateUserInput, UserListParams } from '../types/user';

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: usersKeys.list(params),
    queryFn: ({ signal }) => usersApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useUser(userId: string) {
  return useQuery({
    queryKey: usersKeys.detail(userId),
    queryFn: ({ signal }) => usersApi.detail(userId, signal),
    enabled: Boolean(userId),
    retry: false,
  });
}

export function useRoles() {
  return useQuery({
    queryKey: rolesKeys.list(),
    queryFn: ({ signal }) => usersApi.roles(signal),
    staleTime: 5 * 60_000,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) => usersApi.create(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, input }: { userId: string; input: UpdateUserInput }) =>
      usersApi.update(userId, input),
    onSuccess: async (user) => {
      queryClient.setQueryData(usersKeys.detail(user.id), user);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => usersApi.remove(userId),
    onSuccess: async (_result, userId) => {
      queryClient.removeQueries({ queryKey: usersKeys.detail(userId) });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}
