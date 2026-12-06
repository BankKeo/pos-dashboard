import { api } from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';

export interface ResourceListParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
}

export function createResourceApi<T>(basePath: string) {
  return {
    async list(params: ResourceListParams, signal?: AbortSignal): Promise<PaginatedResponse<T>> {
      const { data } = await api.get<PaginatedResponse<T>>(basePath, { params, signal });

      return data;
    },

    async detail(id: string, signal?: AbortSignal): Promise<T> {
      const { data } = await api.get<ApiResponse<T>>(`${basePath}/${id}`, { signal });

      return data.data;
    },

    async create(input: unknown): Promise<T> {
      const { data } = await api.post<ApiResponse<T>>(basePath, input);

      return data.data;
    },

    async update(id: string, input: unknown): Promise<T> {
      const { data } = await api.patch<ApiResponse<T>>(`${basePath}/${id}`, input);

      return data.data;
    },

    async remove(id: string): Promise<void> {
      await api.delete(`${basePath}/${id}`);
    },

    async setActive(id: string, isActive: boolean): Promise<T> {
      const { data } = await api.post<ApiResponse<T>>(
        `${basePath}/${id}/${isActive ? 'activate' : 'deactivate'}`,
      );

      return data.data;
    },
  };
}
