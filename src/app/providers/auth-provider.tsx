import { useEffect, type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { UNAUTHORIZED_EVENT } from '@/lib/constants';
import { authKeys } from '@/lib/query-keys';
import { authApi } from '@/features/auth/api/auth-api';
import { authStore } from '@/features/auth/auth-store';
import { clearAuthTokens, getAccessToken } from '@/features/auth/token-store';

/**
 * Restores the session from the stored access token and keeps the auth store in
 * sync with global 401 responses. Renders nothing; the store drives the UI.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const hasToken = Boolean(getAccessToken());

  const { data, isError } = useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (data) {
      authStore.setUser(data);
    }
  }, [data]);

  useEffect(() => {
    if (isError) {
      clearAuthTokens();
      authStore.setUnauthenticated();
    }
  }, [isError]);

  useEffect(() => {
    const handleUnauthorized = () => authStore.setUnauthenticated();

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  return children;
}
