import { useCallback, useSyncExternalStore } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { authKeys } from '@/lib/query-keys';
import { authApi } from '../api/auth-api';
import { authStore } from '../auth-store';
import { clearAuthTokens, getRefreshToken, setAuthTokens } from '../token-store';
import type {
  AuthResult,
  AuthUser,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
} from '../types/auth';

function applyAuthResult(result: AuthResult, queryClient: ReturnType<typeof useQueryClient>): void {
  setAuthTokens(result);
  queryClient.setQueryData<AuthUser>(authKeys.me(), result.user);
  authStore.setUser(result.user);
}

export function useAuth() {
  const snapshot = useSyncExternalStore(
    authStore.subscribe,
    authStore.getSnapshot,
    authStore.getSnapshot,
  );
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();

    clearAuthTokens();
    authStore.setUnauthenticated();
    queryClient.clear();

    if (refreshToken) {
      void authApi.logout(refreshToken).catch(() => undefined);
    }

    await navigate({ to: '/login', replace: true });
  }, [navigate, queryClient]);

  return {
    ...snapshot,
    isAuthenticated: snapshot.status === 'authenticated',
    isLoading: snapshot.status === 'loading',
    logout,
  };
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (result) => applyAuthResult(result, queryClient),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: (result) => applyAuthResult(result, queryClient),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => authApi.changePassword(input),
  });
}
