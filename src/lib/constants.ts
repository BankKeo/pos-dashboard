export const APP_NAME = 'Coffee POS';

export const ACCESS_TOKEN_KEY = 'coffee-pos.access-token';
export const REFRESH_TOKEN_KEY = 'coffee-pos.refresh-token';
export const UNAUTHORIZED_EVENT = 'coffee-pos:unauthorized';

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

export const USER_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'name',
  'username',
  'email',
  'lastLoginAt',
] as const;

export const DEMO_CREDENTIALS = {
  email: 'admin@coffee-pos.local',
  password: 'LocalAdmin-2026!',
} as const;
