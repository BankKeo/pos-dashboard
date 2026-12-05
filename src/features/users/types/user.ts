import type { SortOrder } from '@/types/common';
import type { USER_SORT_FIELDS } from '@/lib/constants';

export interface UserRole {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
}

export interface UserStore {
  id: string;
  code: string;
  name: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  defaultStoreId: string | null;
  roles: UserRole[];
  permissions: string[];
  stores: UserStore[];
  createdAt: string;
  updatedAt: string;
}

export type UserSortField = (typeof USER_SORT_FIELDS)[number];

export interface UserListParams {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
  roleId?: string;
  sortBy: UserSortField;
  sortOrder: SortOrder;
}

export interface CreateUserInput {
  name: string;
  username: string;
  email: string;
  password: string;
  phone?: string | null;
  isActive?: boolean;
  roleIds: string[];
}

export interface UpdateUserInput {
  name?: string;
  username?: string;
  email?: string;
  phone?: string | null;
  isActive?: boolean;
  roleIds?: string[];
}

export interface Role {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  _count?: {
    users: number;
  };
}
