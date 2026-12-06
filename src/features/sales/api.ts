import { api } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import type { ApiResponse } from '@/types/api';
import type { SaleDetail } from './types';

export const salesApi = createResourceApi<SaleDetail>('/sales');

export async function voidSale(saleId: string, reason: string): Promise<SaleDetail> {
  const { data } = await api.post<ApiResponse<SaleDetail>>(`/sales/${saleId}/void`, {
    reason,
  });

  return data.data;
}
