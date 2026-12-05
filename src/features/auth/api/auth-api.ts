import { api } from '@/lib/axios';
import { endpoints } from '@/services/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  AuthResult,
  AuthUser,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  RefreshTokenInput,
} from '../types/auth';

export const authApi = {
  async login(input: LoginInput, signal?: AbortSignal): Promise<AuthResult> {
    const { data } = await api.post<ApiResponse<AuthResult>>(endpoints.auth.login, input, {
      signal,
    });

    return data.data;
  },

  async register(input: RegisterInput, signal?: AbortSignal): Promise<AuthResult> {
    const { data } = await api.post<ApiResponse<AuthResult>>(endpoints.auth.register, input, {
      signal,
    });

    return data.data;
  },

  async refresh(input: RefreshTokenInput, signal?: AbortSignal): Promise<AuthResult> {
    const { data } = await api.post<ApiResponse<AuthResult>>(endpoints.auth.refresh, input, {
      signal,
    });

    return data.data;
  },

  async me(signal?: AbortSignal): Promise<AuthUser> {
    const { data } = await api.get<ApiResponse<AuthUser>>(endpoints.auth.me, { signal });

    return data.data;
  },

  async logout(refreshToken: string): Promise<void> {
    await api.post(endpoints.auth.logout, { refreshToken });
  },

  async changePassword(input: ChangePasswordInput, signal?: AbortSignal): Promise<void> {
    await api.post(endpoints.auth.changePassword, input, { signal });
  },
};
