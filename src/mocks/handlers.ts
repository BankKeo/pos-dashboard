import { startOfMonth } from 'date-fns';
import { z } from 'zod';

import type { AuthResult, AuthUser } from '@/features/auth/types/auth';
import type { DashboardSummary } from '@/features/dashboard/types/dashboard';
import type { Role, User, UserSortField, UserStore } from '@/features/users/types/user';
import type { ApiErrorDetail } from '@/types/api';
import { MOCK_STORES } from './data';
import { getMockDatabase, recordMockActivity, saveMockDatabase } from './db';
import type { MockRoleRecord, MockUserRecord } from './types';

export interface MockRequest {
  method: string;
  path: string;
  params: Record<string, unknown>;
  body: unknown;
  authorization: string | undefined;
}

export interface MockResponse {
  status: number;
  data?: unknown;
}

export class MockHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = 'MockHttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function fail(status: number, code: string, message: string, details?: ApiErrorDetail[]): never {
  throw new MockHttpError(status, code, message, details);
}

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address').max(254));

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(50, 'Username must be at most 50 characters')
  .regex(
    /^[a-z0-9._-]+$/,
    'Username may only contain letters, numbers, dots, dashes and underscores',
  );

const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be at most 128 characters');

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().trim().max(30).nullable().optional(),
  isActive: z.boolean().optional(),
  roleIds: z.array(z.string()).min(1, 'At least one role is required'),
  storeIds: z.array(z.string()).optional(),
  defaultStoreId: z.string().nullable().optional(),
});

const updateUserSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
    username: usernameSchema,
    email: emailSchema,
    phone: z.string().trim().max(30).nullable(),
    isActive: z.boolean(),
    roleIds: z.array(z.string()).min(1, 'At least one role is required'),
    storeIds: z.array(z.string()),
    defaultStoreId: z.string().nullable(),
  })
  .partial();

const resetPasswordSchema = z.object({ newPassword: passwordSchema });

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: passwordSchema,
  })
  .refine((input) => input.currentPassword !== input.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });

function parseOrThrow<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);

  if (!result.success) {
    fail(
      422,
      'VALIDATION_ERROR',
      'Validation failed',
      result.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    );
  }

  return result.data;
}

function toPublicUser(user: MockUserRecord): AuthUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    defaultStoreId: user.defaultStoreId,
    roles: user.roles,
    permissions: user.permissions,
    stores: user.stores,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function toRoleResponse(role: MockRoleRecord): Role {
  const userCount = getMockDatabase().users.filter((user) =>
    user.roles.some((userRole) => userRole.id === role.id),
  ).length;

  return {
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    _count: { users: userCount },
  };
}

function rolesByIds(roleIds: string[]): MockRoleRecord[] {
  const database = getMockDatabase();
  const roles = database.roles.filter((role) => roleIds.includes(role.id));

  if (roles.length !== new Set(roleIds).size) {
    fail(400, 'INVALID_ROLE', 'One or more roles do not exist');
  }

  return roles;
}

function storesByIds(storeIds: string[]): UserStore[] {
  const uniqueIds = new Set(storeIds);
  const stores = MOCK_STORES.filter((store) => uniqueIds.has(store.id));

  if (stores.length !== uniqueIds.size) {
    fail(400, 'INVALID_STORE', 'One or more stores do not exist');
  }

  return stores;
}

function assertValidDefaultStore(
  defaultStoreId: string | null | undefined,
  storeIds: string[],
): void {
  if (defaultStoreId && !storeIds.includes(defaultStoreId)) {
    fail(400, 'INVALID_DEFAULT_STORE', 'The default store must be one of the assigned stores');
  }
}

function applyRoles(user: MockUserRecord, roles: MockRoleRecord[]): void {
  user.roles = roles.map((role) => ({ id: role.id, code: role.code, name: role.name }));
  user.permissions = [...new Set(roles.flatMap((role) => role.permissionCodes))].sort();
}

function issueTokens(userId: string): { accessToken: string; refreshToken: string } {
  const now = Date.now();

  return {
    accessToken: `mock-access.${userId}.${now + 15 * 60_000}`,
    refreshToken: `mock-refresh.${userId}.${now + 7 * 24 * 60 * 60_000}`,
  };
}

function parseToken(token: string, kind: 'access' | 'refresh'): string | null {
  const [prefix, userId, expiry] = token.split('.');

  if (prefix !== `mock-${kind}` || !userId || !expiry) {
    return null;
  }

  if (Number(expiry) <= Date.now()) {
    return null;
  }

  return userId;
}

function requireUser(request: MockRequest): MockUserRecord {
  const token = request.authorization?.replace(/^Bearer\s+/i, '');
  const userId = token ? parseToken(token, 'access') : null;
  const user = userId
    ? getMockDatabase().users.find((candidate) => candidate.id === userId)
    : undefined;

  if (!user?.isActive) {
    fail(401, 'UNAUTHORIZED', 'Authentication required');
  }

  return user;
}

function getUserOrThrow(userId: string): MockUserRecord {
  const user = getMockDatabase().users.find((candidate) => candidate.id === userId);

  if (!user) {
    fail(404, 'NOT_FOUND', 'User not found');
  }

  return user;
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function uniqueDetails(details: ApiErrorDetail[]): ApiErrorDetail[] {
  return details.filter(
    (detail, index) =>
      details.findIndex(
        (candidate) => candidate.path === detail.path && candidate.message === detail.message,
      ) === index,
  );
}

function ensureUniqueContact(
  input: { email?: string; username?: string },
  excludeUserId?: string,
): void {
  const database = getMockDatabase();
  const details: ApiErrorDetail[] = [];

  if (
    input.email &&
    database.users.some((user) => user.email === input.email && user.id !== excludeUserId)
  ) {
    details.push({ path: 'email', message: 'A user with this email already exists' });
  }

  if (
    input.username &&
    database.users.some((user) => user.username === input.username && user.id !== excludeUserId)
  ) {
    details.push({ path: 'username', message: 'This username is already taken' });
  }

  if (details.length > 0) {
    fail(422, 'VALIDATION_ERROR', 'Validation failed', uniqueDetails(details));
  }
}

function systemUserRoleCodes(user: MockUserRecord): string[] {
  return user.roles.map((role) => role.code);
}

function handleLogin(request: MockRequest): MockResponse {
  const input = parseOrThrow(loginSchema, request.body);
  const database = getMockDatabase();
  const user = database.users.find((candidate) => candidate.email === input.email);

  if (!user || user.password !== input.password) {
    fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.isActive) {
    fail(403, 'ACCOUNT_DISABLED', 'Account is disabled');
  }

  user.lastLoginAt = new Date().toISOString();
  saveMockDatabase();
  recordMockActivity({
    type: 'auth.login',
    actorName: user.name,
    message: `${user.name} signed in from the admin console`,
  });

  return {
    status: 200,
    data: {
      data: {
        ...issueTokens(user.id),
        user: toPublicUser(user),
      } satisfies AuthResult,
    },
  };
}

function handleRegister(request: MockRequest): MockResponse {
  const input = parseOrThrow(registerSchema, request.body);
  const database = getMockDatabase();

  ensureUniqueContact(input);

  const cashierRole = database.roles.find((role) => role.code === 'CASHIER');

  if (!cashierRole) {
    fail(500, 'INTERNAL_ERROR', 'Default role is not available');
  }

  const now = new Date().toISOString();
  const user: MockUserRecord = {
    id: crypto.randomUUID(),
    name: input.name,
    username: input.username,
    email: input.email,
    phone: null,
    isActive: true,
    lastLoginAt: now,
    defaultStoreId: MOCK_STORES[0]!.id,
    roles: [],
    permissions: [],
    stores: [MOCK_STORES[0]!],
    createdAt: now,
    updatedAt: now,
    password: input.password,
  };

  applyRoles(user, [cashierRole]);
  database.users.unshift(user);
  saveMockDatabase();
  recordMockActivity({
    type: 'user.created',
    actorName: user.name,
    targetName: user.name,
    message: `${user.name} created an account`,
  });

  return {
    status: 201,
    data: {
      data: {
        ...issueTokens(user.id),
        user: toPublicUser(user),
      } satisfies AuthResult,
    },
  };
}

function handleRefresh(request: MockRequest): MockResponse {
  const input = parseOrThrow(refreshSchema, request.body);
  const userId = parseToken(input.refreshToken, 'refresh');
  const user = userId
    ? getMockDatabase().users.find((candidate) => candidate.id === userId)
    : undefined;

  if (!user?.isActive) {
    fail(401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token');
  }

  return {
    status: 200,
    data: {
      data: {
        ...issueTokens(user.id),
        user: toPublicUser(user),
      } satisfies AuthResult,
    },
  };
}

function handleMe(request: MockRequest): MockResponse {
  return { status: 200, data: { data: toPublicUser(requireUser(request)) } };
}

function handleChangePassword(request: MockRequest): MockResponse {
  const user = requireUser(request);
  const input = parseOrThrow(changePasswordSchema, request.body);

  if (user.password !== input.currentPassword) {
    fail(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  }

  user.password = input.newPassword;
  user.updatedAt = new Date().toISOString();
  saveMockDatabase();
  recordMockActivity({
    type: 'auth.password_changed',
    actorName: user.name,
    message: `${user.name} changed their password`,
  });

  return { status: 204 };
}

function listUsers(request: MockRequest): MockResponse {
  requireUser(request);

  const database = getMockDatabase();
  const page = Math.max(1, Math.floor(toNumber(request.params.page, 1)));
  const limit = Math.min(100, Math.max(1, Math.floor(toNumber(request.params.limit, 20))));
  const search = String(request.params.search ?? '')
    .trim()
    .toLowerCase();
  const statusParam =
    request.params.isActive === 'true'
      ? true
      : request.params.isActive === 'false'
        ? false
        : undefined;
  const roleId = String(request.params.roleId ?? '').trim();
  const storeId = String(request.params.storeId ?? '').trim();
  const sortByParam = String(request.params.sortBy ?? 'createdAt');
  const sortBy = (
    ['createdAt', 'updatedAt', 'name', 'username', 'email', 'lastLoginAt'] as UserSortField[]
  ).includes(sortByParam as UserSortField)
    ? (sortByParam as UserSortField)
    : 'createdAt';
  const sortOrder = request.params.sortOrder === 'asc' ? 'asc' : 'desc';

  let users = database.users.map(toPublicUser);

  if (search) {
    users = users.filter((user) =>
      [user.name, user.username, user.email, user.phone ?? '']
        .join(' ')
        .toLowerCase()
        .includes(search),
    );
  }

  if (statusParam !== undefined) {
    users = users.filter((user) => user.isActive === statusParam);
  }

  if (roleId) {
    users = users.filter((user) => user.roles.some((role) => role.id === roleId));
  }

  if (storeId) {
    users = users.filter((user) => user.stores.some((store) => store.id === storeId));
  }

  users.sort((left: User, right: User) => {
    const leftValue = left[sortBy];
    const rightValue = right[sortBy];
    const leftComparable = leftValue ?? '';
    const rightComparable = rightValue ?? '';
    const result = String(leftComparable).localeCompare(String(rightComparable), undefined, {
      numeric: true,
    });

    return sortOrder === 'asc' ? result : -result;
  });

  const total = users.length;
  const offset = (page - 1) * limit;
  const paginated = users.slice(offset, offset + limit);

  return {
    status: 200,
    data: {
      data: paginated,
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    },
  };
}

function createUser(request: MockRequest): MockResponse {
  const actor = requireUser(request);
  const input = parseOrThrow(createUserSchema, request.body);
  const database = getMockDatabase();

  ensureUniqueContact(input);

  const roles = rolesByIds(input.roleIds);
  const storeIds = [...new Set(input.storeIds ?? [])];
  const stores = storesByIds(storeIds);
  const defaultStoreId = input.defaultStoreId ?? null;

  assertValidDefaultStore(defaultStoreId, storeIds);

  const now = new Date().toISOString();
  const user: MockUserRecord = {
    id: crypto.randomUUID(),
    name: input.name,
    username: input.username,
    email: input.email,
    phone: input.phone ?? null,
    isActive: input.isActive ?? true,
    lastLoginAt: null,
    defaultStoreId,
    roles: [],
    permissions: [],
    stores,
    createdAt: now,
    updatedAt: now,
    password: input.password,
  };

  applyRoles(user, roles);
  database.users.unshift(user);
  saveMockDatabase();
  recordMockActivity({
    type: 'user.created',
    actorName: actor.name,
    targetName: user.name,
    message: `${user.name} was invited as a ${user.roles[0]?.name ?? 'team member'}`,
  });

  return { status: 201, data: { data: toPublicUser(user) } };
}

function updateUser(request: MockRequest, userId: string): MockResponse {
  const actor = requireUser(request);
  const user = getUserOrThrow(userId);
  const input = parseOrThrow(updateUserSchema, request.body);

  if (Object.keys(input).length === 0) {
    fail(422, 'VALIDATION_ERROR', 'Validation failed', [
      { path: 'body', message: 'At least one field must be provided' },
    ]);
  }

  ensureUniqueContact(input, user.id);

  if (input.isActive === false && user.id === actor.id) {
    fail(409, 'CANNOT_DEACTIVATE_SELF', 'You cannot deactivate your own account');
  }

  if (input.name !== undefined) {
    user.name = input.name;
  }

  if (input.username !== undefined) {
    user.username = input.username;
  }

  if (input.email !== undefined) {
    user.email = input.email;
  }

  if (input.phone !== undefined) {
    user.phone = input.phone;
  }

  if (input.isActive !== undefined) {
    user.isActive = input.isActive;
  }

  if (input.roleIds !== undefined) {
    applyRoles(user, rolesByIds(input.roleIds));
  }

  let finalStoreIds = user.stores.map((store) => store.id);

  if (input.storeIds !== undefined) {
    const stores = storesByIds([...new Set(input.storeIds)]);
    user.stores = stores;
    finalStoreIds = stores.map((store) => store.id);

    if (user.defaultStoreId && !finalStoreIds.includes(user.defaultStoreId)) {
      user.defaultStoreId = null;
    }
  }

  if (input.defaultStoreId !== undefined) {
    assertValidDefaultStore(input.defaultStoreId, finalStoreIds);
    user.defaultStoreId = input.defaultStoreId;
  }

  user.updatedAt = new Date().toISOString();
  saveMockDatabase();
  recordMockActivity({
    type: 'user.updated',
    actorName: actor.name,
    targetName: user.name,
    message: `${user.name}’s profile was updated`,
  });

  return { status: 200, data: { data: toPublicUser(user) } };
}

function deleteUser(request: MockRequest, userId: string): MockResponse {
  const actor = requireUser(request);
  const user = getUserOrThrow(userId);

  if (user.id === actor.id) {
    fail(409, 'CANNOT_DELETE_SELF', 'You cannot delete your own account');
  }

  if (systemUserRoleCodes(user).includes('SUPER_ADMIN')) {
    fail(409, 'LAST_ADMIN', 'The super administrator cannot be deleted');
  }

  const database = getMockDatabase();
  database.users = database.users.filter((candidate) => candidate.id !== user.id);
  saveMockDatabase();
  recordMockActivity({
    type: 'user.deleted',
    actorName: actor.name,
    targetName: user.name,
    message: `${user.name}’s account was deleted`,
  });

  return { status: 204 };
}

function setUserActive(request: MockRequest, userId: string, isActive: boolean): MockResponse {
  const actor = requireUser(request);
  const user = getUserOrThrow(userId);

  if (!isActive && user.id === actor.id) {
    fail(400, 'SELF_DEACTIVATION', 'You cannot deactivate your own account');
  }

  if (!isActive && systemUserRoleCodes(user).includes('SUPER_ADMIN')) {
    fail(409, 'LAST_ADMIN', 'The super administrator cannot be deactivated');
  }

  user.isActive = isActive;
  user.updatedAt = new Date().toISOString();
  saveMockDatabase();
  recordMockActivity({
    type: 'user.updated',
    actorName: actor.name,
    targetName: user.name,
    message: isActive ? `${user.name} was activated` : `${user.name} was deactivated`,
  });

  return { status: 200, data: { data: toPublicUser(user) } };
}

function resetUserPassword(request: MockRequest, userId: string): MockResponse {
  const actor = requireUser(request);
  const user = getUserOrThrow(userId);
  const input = parseOrThrow(resetPasswordSchema, request.body);

  user.password = input.newPassword;
  saveMockDatabase();
  recordMockActivity({
    type: 'user.updated',
    actorName: actor.name,
    targetName: user.name,
    message: `${user.name}’s password was reset`,
  });

  return { status: 204 };
}

function getStoreList(request: MockRequest): MockResponse {
  requireUser(request);

  const search = String(request.params.search ?? '')
    .trim()
    .toLowerCase();
  const stores = MOCK_STORES.map((store) => ({
    ...store,
    isActive: true,
    description: null,
    city: null,
  }))
    .filter(
      (store) =>
        !search ||
        [store.name, store.code, store.city ?? ''].join(' ').toLowerCase().includes(search),
    )
    .sort((left, right) => left.name.localeCompare(right.name));

  return {
    status: 200,
    data: {
      data: stores,
      meta: { page: 1, limit: stores.length, total: stores.length, totalPages: 1 },
    },
  };
}

function getRoleList(request: MockRequest): MockResponse {
  requireUser(request);

  const database = getMockDatabase();
  const search = String(request.params.search ?? '')
    .trim()
    .toLowerCase();
  const roles = database.roles
    .filter(
      (role) =>
        !search ||
        [role.name, role.code, role.description].join(' ').toLowerCase().includes(search),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map(toRoleResponse);

  return {
    status: 200,
    data: {
      data: roles,
      meta: { page: 1, limit: roles.length, total: roles.length, totalPages: 1 },
    },
  };
}

function dashboardSummary(request: MockRequest): MockResponse {
  requireUser(request);

  const database = getMockDatabase();
  const users = database.users.map(toPublicUser);
  const monthStart = startOfMonth(new Date()).getTime();
  const totalUsers = users.length;
  const activeUsers = users.filter((user) => user.isActive).length;
  const inactiveUsers = totalUsers - activeUsers;
  const newUsersThisMonth = users.filter(
    (user) => new Date(user.createdAt).getTime() >= monthStart,
  ).length;
  const activeRate = totalUsers === 0 ? 0 : Math.round((activeUsers / totalUsers) * 100);

  const roleBreakdown = database.roles
    .map((role) => ({
      roleId: role.id,
      roleCode: role.code,
      roleName: role.name,
      count: users.filter((user) => user.roles.some((userRole) => userRole.id === role.id)).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) => right.count - left.count);

  const recentUsers = [...users]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 5);

  const summary: DashboardSummary = {
    stats: {
      totalUsers,
      activeUsers,
      inactiveUsers,
      newUsersThisMonth,
      activeRate,
    },
    recentUsers,
    activity: database.activity.slice(0, 8),
    roleBreakdown,
  };

  return { status: 200, data: { data: summary } };
}

export function handleMockRequest(request: MockRequest): MockResponse {
  const { method, path } = request;

  if (method === 'post' && path === '/auth/login') {
    return handleLogin(request);
  }

  if (method === 'post' && path === '/auth/register') {
    return handleRegister(request);
  }

  if (method === 'post' && path === '/auth/refresh') {
    return handleRefresh(request);
  }

  if (method === 'post' && path === '/auth/logout') {
    return { status: 204 };
  }

  if (method === 'get' && path === '/auth/me') {
    return handleMe(request);
  }

  if (method === 'post' && path === '/auth/change-password') {
    return handleChangePassword(request);
  }

  if (method === 'get' && path === '/dashboard/summary') {
    return dashboardSummary(request);
  }

  if (method === 'get' && path === '/roles') {
    return getRoleList(request);
  }

  if (method === 'get' && path === '/stores') {
    return getStoreList(request);
  }

  if (method === 'get' && path === '/users') {
    return listUsers(request);
  }

  if (method === 'post' && path === '/users') {
    return createUser(request);
  }

  const activeMatch = path.match(/^\/users\/([^/]+)\/(activate|deactivate)$/);

  if (method === 'post' && activeMatch?.[1] && activeMatch[2]) {
    return setUserActive(
      request,
      decodeURIComponent(activeMatch[1]),
      activeMatch[2] === 'activate',
    );
  }

  const passwordMatch = path.match(/^\/users\/([^/]+)\/password$/);

  if (method === 'patch' && passwordMatch?.[1]) {
    return resetUserPassword(request, decodeURIComponent(passwordMatch[1]));
  }

  const userMatch = path.match(/^\/users\/([^/]+)$/);

  if (userMatch?.[1]) {
    const userId = decodeURIComponent(userMatch[1]);

    if (method === 'get') {
      requireUser(request);

      return { status: 200, data: { data: toPublicUser(getUserOrThrow(userId)) } };
    }

    if (method === 'patch') {
      return updateUser(request, userId);
    }

    if (method === 'delete') {
      return deleteUser(request, userId);
    }
  }

  fail(404, 'NOT_FOUND', 'The requested resource was not found');
}
