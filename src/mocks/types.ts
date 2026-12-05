import type { AuthTokenPair, AuthUser } from '@/features/auth/types/auth';

export type AuthActivityType =
  'user.created' | 'user.updated' | 'user.deleted' | 'auth.login' | 'auth.password_changed';

export interface MockRoleRecord {
  id: string;
  code: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissionCodes: string[];
}

export interface MockUserRecord extends AuthUser {
  password: string;
}

export interface MockActivityRecord {
  id: string;
  type: AuthActivityType;
  actorName: string;
  targetName?: string;
  message: string;
  timestamp: string;
}

export interface MockDatabase {
  users: MockUserRecord[];
  roles: MockRoleRecord[];
  activity: MockActivityRecord[];
}

export interface MockSession extends AuthTokenPair {
  user: AuthUser;
}
