import { api } from '@/lib/axios';
import { endpoints } from '@/services/api/endpoints';
import type { ApiResponse, BooleanQuery, PaginatedResponse } from '@/types/api';
import type { CreateUserInput, Role, UpdateUserInput, User, UserListParams } from '../types/user';

function toQueryParams(params: UserListParams): Record<string, string | number | undefined> {
  return {
    page: params.page,
    limit: params.limit,
    search: params.search,
    isActive: params.isActive === undefined ? undefined : (String(params.isActive) as BooleanQuery),
    roleId: params.roleId,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
}

export const usersApi = {
  async list(params: UserListParams, signal?: AbortSignal): Promise<PaginatedResponse<User>> {
    const { data } = await api.get<PaginatedResponse<User>>(endpoints.users.list, {
      params: toQueryParams(params),
      signal,
    });

    return data;
  },

  async detail(userId: string, signal?: AbortSignal): Promise<User> {
    const { data } = await api.get<ApiResponse<User>>(endpoints.users.detail(userId), { signal });

    return data.data;
  },

  async create(input: CreateUserInput): Promise<User> {
    const { data } = await api.post<ApiResponse<User>>(endpoints.users.list, input);

    return data.data;
  },

  async update(userId: string, input: UpdateUserInput): Promise<User> {
    const { data } = await api.patch<ApiResponse<User>>(endpoints.users.detail(userId), input);

    return data.data;
  },

  async remove(userId: string): Promise<void> {
    await api.delete(endpoints.users.detail(userId));
  },

  async roles(signal?: AbortSignal): Promise<Role[]> {
    const { data } = await api.get<PaginatedResponse<Role>>(endpoints.roles.list, {
      params: { limit: 100, sortBy: 'name', sortOrder: 'asc' },
      signal,
    });

    return data.data;
  },
};
