import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@/app/config/env';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '@/features/auth/token-store';
import { UNAUTHORIZED_EVENT } from '@/lib/constants';
import { endpoints } from '@/services/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type { AuthTokenPair } from '@/features/auth/types/auth';

export const api = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  timeout: 20_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_ENDPOINTS = [
  endpoints.auth.login,
  endpoints.auth.register,
  endpoints.auth.refresh,
  endpoints.auth.logout,
] as const;

function isAuthEndpoint(url: string | undefined): boolean {
  return AUTH_ENDPOINTS.some((endpoint) => url?.endsWith(endpoint));
}

let refreshRequest: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const { data } = await api.post<ApiResponse<AuthTokenPair>>(endpoints.auth.refresh, {
    refreshToken,
  });

  setAuthTokens(data.data);

  return data.data.accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      refreshRequest ??= refreshAccessToken().finally(() => {
        refreshRequest = null;
      });

      const accessToken = await refreshRequest;
      originalRequest.headers.set('Authorization', `Bearer ${accessToken}`);

      return api(originalRequest);
    } catch (refreshError) {
      clearAuthTokens();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      return Promise.reject(refreshError);
    }
  },
);
