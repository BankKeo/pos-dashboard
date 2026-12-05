import { api } from '@/lib/axios';
import { endpoints } from '@/services/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type { DashboardSummary } from '../types/dashboard';

export const dashboardApi = {
  async summary(signal?: AbortSignal): Promise<DashboardSummary> {
    const { data } = await api.get<ApiResponse<DashboardSummary>>(endpoints.dashboard.summary, {
      signal,
    });

    return data.data;
  },
};
