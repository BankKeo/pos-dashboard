import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/hooks/use-auth';
import type { UserStore } from '@/features/users/types/user';

const STORAGE_KEY = 'coffee-pos.selected-store';

interface SelectedStoreContextValue {
  stores: UserStore[];
  selectedStoreId: string;
  selectedStore: UserStore | null;
  setSelectedStoreId: (storeId: string) => void;
}

const SelectedStoreContext = createContext<SelectedStoreContextValue | null>(null);

function readStoredStoreId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function SelectedStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const stores = useMemo(() => user?.stores ?? [], [user?.stores]);
  const defaultStoreId = user?.defaultStoreId ?? null;
  const [preferredStoreId, setPreferredStoreId] = useState<string | null>(() =>
    readStoredStoreId(),
  );

  const selectedStoreId = useMemo(() => {
    if (preferredStoreId && stores.some((store) => store.id === preferredStoreId)) {
      return preferredStoreId;
    }

    if (defaultStoreId && stores.some((store) => store.id === defaultStoreId)) {
      return defaultStoreId;
    }

    return stores[0]?.id ?? '';
  }, [preferredStoreId, stores, defaultStoreId]);

  const setSelectedStoreId = (storeId: string) => {
    setPreferredStoreId(storeId);

    try {
      window.localStorage.setItem(STORAGE_KEY, storeId);
    } catch {
      // Selection still applies for the current session.
    }
  };

  const value = useMemo<SelectedStoreContextValue>(
    () => ({
      stores,
      selectedStoreId,
      selectedStore: stores.find((store) => store.id === selectedStoreId) ?? null,
      setSelectedStoreId,
    }),
    [stores, selectedStoreId],
  );

  return <SelectedStoreContext.Provider value={value}>{children}</SelectedStoreContext.Provider>;
}

export function useSelectedStore(): SelectedStoreContextValue {
  const context = useContext(SelectedStoreContext);

  if (!context) {
    throw new Error('useSelectedStore must be used within SelectedStoreProvider');
  }

  return context;
}
