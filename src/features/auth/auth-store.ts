import { getAccessToken } from './token-store';
import type { AuthState, AuthUser } from './types/auth';

type Listener = () => void;

let state: AuthState = {
  status: getAccessToken() ? 'loading' : 'unauthenticated',
  user: null,
};

const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export const authStore = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): AuthState {
    return state;
  },

  hasToken(): boolean {
    return Boolean(getAccessToken());
  },

  setUser(user: AuthUser): void {
    state = { status: 'authenticated', user };
    emit();
  },

  setUnauthenticated(): void {
    state = { status: 'unauthenticated', user: null };
    emit();
  },
};

export type AuthStore = typeof authStore;
