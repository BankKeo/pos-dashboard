import { subDays, subHours } from 'date-fns';

import type { UserRole, UserStore } from '@/features/users/types/user';
import type { MockActivityRecord, MockDatabase, MockRoleRecord, MockUserRecord } from './types';

const ALL_PERMISSIONS = [
  'users.view',
  'users.create',
  'users.update',
  'users.delete',
  'roles.view',
  'roles.manage',
  'stores.view',
  'stores.manage',
  'reports.view',
  'reports.profit.view',
  'products.view',
  'products.create',
  'products.update',
  'categories.view',
  'brands.view',
  'units.view',
  'taxes.view',
  'customers.view',
  'customers.create',
  'customers.update',
  'suppliers.view',
  'inventory.view',
  'inventory.adjust',
  'warehouses.view',
  'purchase_orders.view',
  'sales.view',
  'sales.view_all',
  'sales.create',
  'sales.complete',
  'payments.view',
  'payments.process',
  'shifts.view',
  'registers.view',
  'settings.view',
  'settings.manage',
  'audit.view',
  'expenses.view',
] as const;

const MANAGER_PERMISSIONS = [
  'users.view',
  'roles.view',
  'stores.view',
  'reports.view',
  'reports.profit.view',
  'products.view',
  'products.create',
  'products.update',
  'categories.view',
  'brands.view',
  'units.view',
  'taxes.view',
  'customers.view',
  'customers.create',
  'customers.update',
  'suppliers.view',
  'inventory.view',
  'inventory.adjust',
  'warehouses.view',
  'purchase_orders.view',
  'sales.view',
  'sales.view_all',
  'payments.view',
  'shifts.view',
  'registers.view',
  'expenses.view',
];

const CASHIER_PERMISSIONS = [
  'stores.view',
  'customers.view',
  'customers.create',
  'products.view',
  'categories.view',
  'brands.view',
  'units.view',
  'taxes.view',
  'registers.view',
  'shifts.view',
  'sales.view',
  'sales.create',
  'sales.complete',
  'payments.view',
  'payments.process',
  'receipts.view',
  'refunds.view',
];

const STOCK_KEEPER_PERMISSIONS = [
  'stores.view',
  'products.view',
  'categories.view',
  'brands.view',
  'units.view',
  'suppliers.view',
  'inventory.view',
  'inventory.adjust',
  'warehouses.view',
  'stock_movements.view',
  'purchase_orders.view',
  'goods_receipts.view',
];

const ROLES: MockRoleRecord[] = [
  {
    id: 'role-super-admin',
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Full access to every resource',
    isSystem: true,
    permissionCodes: [...ALL_PERMISSIONS],
  },
  {
    id: 'role-admin',
    code: 'ADMIN',
    name: 'Admin',
    description: 'Administrative access to the business',
    isSystem: true,
    permissionCodes: [...ALL_PERMISSIONS],
  },
  {
    id: 'role-manager',
    code: 'MANAGER',
    name: 'Manager',
    description: 'Manages store operations, catalog and staff visibility',
    isSystem: true,
    permissionCodes: [...MANAGER_PERMISSIONS],
  },
  {
    id: 'role-cashier',
    code: 'CASHIER',
    name: 'Cashier',
    description: 'Handles sales and customers',
    isSystem: true,
    permissionCodes: [...CASHIER_PERMISSIONS],
  },
  {
    id: 'role-stock-keeper',
    code: 'STOCK_KEEPER',
    name: 'Stock Keeper',
    description: 'Manages inventory, receiving and stock counts',
    isSystem: true,
    permissionCodes: [...STOCK_KEEPER_PERMISSIONS],
  },
];

export const MOCK_STORES: UserStore[] = [
  { id: 'store-main', code: 'MAIN', name: 'Main Store' },
  { id: 'store-roastery', code: 'ROASTERY', name: 'Roastery' },
];

const PEOPLE = [
  'Aisha Rahman',
  'Marcus Chen',
  'Elena Petrova',
  'Diego Alvarez',
  'Priya Nair',
  'Noah Williams',
  'Sofia Rossi',
  'Liam Connor',
  'Mei Lin',
  'Omar Haddad',
  'Hannah Schmidt',
  'Lucas Moreau',
  'Fatima Zahra',
  'Kenji Tanaka',
  'Ava Thompson',
  'Mateo Garcia',
  'Zara Khan',
  'Ethan Brooks',
  'Nina Kovacs',
  'Samuel Adeyemi',
  'Chloe Dubois',
  'Ravi Patel',
  'Isla Campbell',
  'Jonas Weber',
  'Leila Hosseini',
  'Tomas Silva',
  'Grace Kim',
  'Adam Novak',
  'Yuki Sato',
  'Maya Okafor',
] as const;

const INACTIVE_INDEXES = new Set([6, 13, 21, 28]);
const MANAGER_INDEXES = new Set([1, 7, 14, 22, 29]);
const STOCK_KEEPER_INDEXES = new Set([5, 11, 18, 25]);

function emailFor(name: string): string {
  return `${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')}@coffee-pos.local`;
}

function userNameFor(email: string): string {
  return email.split('@')[0] ?? email;
}

function roleFor(index: number): UserRole {
  const code = MANAGER_INDEXES.has(index)
    ? 'MANAGER'
    : STOCK_KEEPER_INDEXES.has(index)
      ? 'STOCK_KEEPER'
      : 'CASHIER';
  const role = ROLES.find((candidate) => candidate.code === code) ?? ROLES[3]!;

  return { id: role.id, code: role.code, name: role.name };
}

function permissionsFor(roles: UserRole[]): string[] {
  const codes = new Set<string>();

  for (const userRole of roles) {
    const role = ROLES.find((candidate) => candidate.id === userRole.id);

    for (const code of role?.permissionCodes ?? []) {
      codes.add(code);
    }
  }

  return [...codes].sort();
}

function storesFor(index: number): UserStore[] {
  return MANAGER_INDEXES.has(index) ? MOCK_STORES : [MOCK_STORES[0]!];
}

function createUser(index: number): MockUserRecord {
  const name = PEOPLE[index] ?? `Team Member ${index + 1}`;
  const email = emailFor(name);
  const createdAt = subDays(new Date(), Math.max(3, 320 - index * 11)).toISOString();
  const isActive = !INACTIVE_INDEXES.has(index);
  const roles = [roleFor(index)];
  const lastLoginAt = isActive
    ? subHours(new Date(), ((index * 13) % 240) + 1).toISOString()
    : subDays(new Date(), 45 + index).toISOString();

  return {
    id: `user-${index + 1}`,
    name,
    username: userNameFor(email),
    email,
    phone: `+1 (555) 010-${String(1000 + index).slice(-4)}`,
    isActive,
    lastLoginAt,
    defaultStoreId: MOCK_STORES[0]!.id,
    roles,
    permissions: permissionsFor(roles),
    stores: storesFor(index),
    createdAt,
    updatedAt: subDays(new Date(), Math.max(1, 200 - index * 7)).toISOString(),
    password: 'CoffeeTeam-2026!',
  };
}

function createAdmin(): MockUserRecord {
  const now = new Date();
  const roles: UserRole[] = [{ id: 'role-super-admin', code: 'SUPER_ADMIN', name: 'Super Admin' }];

  return {
    id: 'user-admin',
    name: 'Store Admin',
    username: 'admin',
    email: 'admin@coffee-pos.local',
    phone: '+1 (555) 010-0000',
    isActive: true,
    lastLoginAt: subHours(now, 2).toISOString(),
    defaultStoreId: MOCK_STORES[0]!.id,
    roles,
    permissions: permissionsFor(roles),
    stores: MOCK_STORES,
    createdAt: subDays(now, 420).toISOString(),
    updatedAt: subDays(now, 4).toISOString(),
    password: 'LocalAdmin-2026!',
  };
}

function createActivity(): MockActivityRecord[] {
  return [
    {
      id: 'activity-1',
      type: 'user.created',
      actorName: 'Store Admin',
      targetName: 'Maya Okafor',
      message: 'Maya Okafor was invited as a Cashier',
      timestamp: subHours(new Date(), 2).toISOString(),
    },
    {
      id: 'activity-2',
      type: 'user.updated',
      actorName: 'Store Admin',
      targetName: 'Priya Nair',
      message: 'Priya Nair was assigned to the Roastery store',
      timestamp: subHours(new Date(), 6).toISOString(),
    },
    {
      id: 'activity-3',
      type: 'auth.login',
      actorName: 'Hannah Schmidt',
      message: 'Hannah Schmidt signed in from the admin console',
      timestamp: subHours(new Date(), 9).toISOString(),
    },
    {
      id: 'activity-4',
      type: 'user.updated',
      actorName: 'Store Admin',
      targetName: 'Sofia Rossi',
      message: 'Sofia Rossi’s password was reset',
      timestamp: subDays(new Date(), 1).toISOString(),
    },
    {
      id: 'activity-5',
      type: 'user.created',
      actorName: 'Store Admin',
      targetName: 'Yuki Sato',
      message: 'Yuki Sato joined the team as a Cashier',
      timestamp: subDays(new Date(), 2).toISOString(),
    },
    {
      id: 'activity-6',
      type: 'user.deleted',
      actorName: 'Store Admin',
      targetName: 'Former Employee',
      message: 'A former employee account was removed',
      timestamp: subDays(new Date(), 3).toISOString(),
    },
    {
      id: 'activity-7',
      type: 'auth.login',
      actorName: 'Jonas Weber',
      message: 'Jonas Weber signed in from the admin console',
      timestamp: subDays(new Date(), 4).toISOString(),
    },
    {
      id: 'activity-8',
      type: 'user.updated',
      actorName: 'Store Admin',
      targetName: 'Adam Novak',
      message: 'Adam Novak was deactivated',
      timestamp: subDays(new Date(), 6).toISOString(),
    },
    {
      id: 'activity-9',
      type: 'user.created',
      actorName: 'Store Admin',
      targetName: 'Grace Kim',
      message: 'Grace Kim was invited as a Cashier',
      timestamp: subDays(new Date(), 8).toISOString(),
    },
  ];
}

export function createSeedDatabase(): MockDatabase {
  const users = [createAdmin(), ...PEOPLE.map((_, index) => createUser(index))];

  return {
    users,
    roles: ROLES,
    activity: createActivity(),
  };
}
