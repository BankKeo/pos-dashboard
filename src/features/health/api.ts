import axios from 'axios';

import { env } from '@/app/config/env';

export interface HealthResult {
  status: string;
  database?: string;
  uptime?: number;
  timestamp: string;
}

function apiOrigin(): string {
  if (/^https?:\/\//i.test(env.VITE_API_BASE_URL)) {
    return new URL(env.VITE_API_BASE_URL).origin;
  }

  return '';
}

export async function fetchHealthProbe(path: '/health' | '/ready'): Promise<HealthResult> {
  const { data } = await axios.get<HealthResult>(`${apiOrigin()}${path}`, {
    timeout: 10_000,
  });

  return data;
}
