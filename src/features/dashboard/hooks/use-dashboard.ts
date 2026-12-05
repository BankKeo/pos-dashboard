import { useQuery } from '@tanstack/react-query';

import { dashboardKeys } from '@/lib/query-keys';
import { dashboardApi } from '../api/dashboard-api';

export function useDashboardSummary(enabled = true) {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: ({ signal }) => dashboardApi.summary(signal),
    staleTime: 60_000,
    enabled,
  });
}
