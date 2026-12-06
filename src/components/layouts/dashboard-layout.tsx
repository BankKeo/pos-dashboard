import { useEffect, useState } from 'react';

import { Link, Outlet, useMatchRoute, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  ArrowLeftRight,
  Banknote,
  BarChart3,
  Boxes,
  Building2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Contact,
  CreditCard,
  FolderTree,
  HeartPulse,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Package,
  PackageCheck,
  Pause,
  Percent,
  Printer,
  ReceiptText,
  Ruler,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Tag,
  TicketPercent,
  Truck,
  Undo2,
  UserRound,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';

import { env, isMockApi } from '@/app/config/env';
import { FullPageLoader } from '@/components/shared/loading';
import { Logo } from '@/components/shared/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ChangePasswordDialog } from '@/features/auth/components/change-password-dialog';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { StoreSelector } from '@/features/stores/components/store-selector';
import { cn } from '@/lib/utils';

type NavTo =
  | '/dashboard'
  | '/dashboard/pos'
  | '/dashboard/sales'
  | '/dashboard/held-sales'
  | '/dashboard/payments'
  | '/dashboard/receipts'
  | '/dashboard/refunds'
  | '/dashboard/registers'
  | '/dashboard/shifts'
  | '/dashboard/users'
  | '/dashboard/roles'
  | '/dashboard/permissions'
  | '/dashboard/stores'
  | '/dashboard/settings'
  | '/dashboard/catalog/products'
  | '/dashboard/catalog/categories'
  | '/dashboard/catalog/brands'
  | '/dashboard/catalog/units'
  | '/dashboard/catalog/taxes'
  | '/dashboard/catalog/discounts'
  | '/dashboard/inventory'
  | '/dashboard/inventory/warehouses'
  | '/dashboard/inventory/adjustments'
  | '/dashboard/inventory/counts'
  | '/dashboard/inventory/movements'
  | '/dashboard/inventory/transfers'
  | '/dashboard/inventory/purchase-orders'
  | '/dashboard/inventory/goods-receipts'
  | '/dashboard/suppliers'
  | '/dashboard/finance/expenses'
  | '/dashboard/finance/expense-categories'
  | '/dashboard/finance/cash-transactions'
  | '/dashboard/customers'
  | '/dashboard/reports'
  | '/dashboard/audit-logs'
  | '/dashboard/health';

interface NavItem {
  to: NavTo;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  requiredPermission?: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
      {
        to: '/dashboard/pos',
        label: 'Point of Sale',
        icon: ShoppingCart,
        requiredPermission: 'sales.create',
      },
      {
        to: '/dashboard/sales',
        label: 'Sales',
        icon: ReceiptText,
        requiredPermission: 'sales.view',
      },
      {
        to: '/dashboard/held-sales',
        label: 'Held sales',
        icon: Pause,
        requiredPermission: 'sales.view',
      },
      {
        to: '/dashboard/payments',
        label: 'Payments',
        icon: CreditCard,
        requiredPermission: 'payments.view',
      },
      {
        to: '/dashboard/receipts',
        label: 'Receipts',
        icon: Printer,
        requiredPermission: 'receipts.view',
      },
      {
        to: '/dashboard/refunds',
        label: 'Refunds',
        icon: Undo2,
        requiredPermission: 'refunds.view',
      },
      {
        to: '/dashboard/registers',
        label: 'Registers',
        icon: Monitor,
        requiredPermission: 'registers.view',
      },
      { to: '/dashboard/shifts', label: 'Shifts', icon: Clock, requiredPermission: 'shifts.view' },
    ],
  },
  {
    label: 'Core',
    items: [
      { to: '/dashboard/users', label: 'Users', icon: Users, requiredPermission: 'users.view' },
      {
        to: '/dashboard/roles',
        label: 'Roles',
        icon: ShieldCheck,
        requiredPermission: 'roles.view',
      },
      {
        to: '/dashboard/permissions',
        label: 'Permissions',
        icon: KeyRound,
        requiredPermission: 'permissions.view',
      },
      { to: '/dashboard/stores', label: 'Stores', icon: Store, requiredPermission: 'stores.view' },
      {
        to: '/dashboard/settings',
        label: 'Settings',
        icon: Settings,
        requiredPermission: 'settings.view',
      },
    ],
  },
  {
    label: 'Catalog',
    items: [
      {
        to: '/dashboard/catalog/products',
        label: 'Products',
        icon: Package,
        requiredPermission: 'products.view',
      },
      {
        to: '/dashboard/catalog/categories',
        label: 'Categories',
        icon: FolderTree,
        requiredPermission: 'categories.view',
      },
      {
        to: '/dashboard/catalog/brands',
        label: 'Brands',
        icon: Tag,
        requiredPermission: 'brands.view',
      },
      {
        to: '/dashboard/catalog/units',
        label: 'Units',
        icon: Ruler,
        requiredPermission: 'units.view',
      },
      {
        to: '/dashboard/catalog/taxes',
        label: 'Taxes',
        icon: Percent,
        requiredPermission: 'taxes.view',
      },
      {
        to: '/dashboard/catalog/discounts',
        label: 'Discounts',
        icon: TicketPercent,
        requiredPermission: 'discounts.view',
      },
    ],
  },
  {
    label: 'Inventory',
    items: [
      {
        to: '/dashboard/inventory',
        label: 'Inventory',
        icon: Boxes,
        requiredPermission: 'inventory.view',
      },
      {
        to: '/dashboard/inventory/warehouses',
        label: 'Warehouses',
        icon: Warehouse,
        requiredPermission: 'warehouses.view',
      },
      {
        to: '/dashboard/inventory/adjustments',
        label: 'Stock adjustments',
        icon: SlidersHorizontal,
        requiredPermission: 'inventory.view',
      },
      {
        to: '/dashboard/inventory/counts',
        label: 'Stock counts',
        icon: ClipboardCheck,
        requiredPermission: 'stock_counts.view',
      },
      {
        to: '/dashboard/inventory/movements',
        label: 'Stock movements',
        icon: ArrowLeftRight,
        requiredPermission: 'stock_movements.view',
      },
      {
        to: '/dashboard/inventory/transfers',
        label: 'Stock transfers',
        icon: Truck,
        requiredPermission: 'stock_transfers.view',
      },
      {
        to: '/dashboard/inventory/purchase-orders',
        label: 'Purchase orders',
        icon: ClipboardList,
        requiredPermission: 'purchase_orders.view',
      },
      {
        to: '/dashboard/inventory/goods-receipts',
        label: 'Goods receipts',
        icon: PackageCheck,
        requiredPermission: 'goods_receipts.view',
      },
    ],
  },
  {
    label: 'Purchasing',
    items: [
      {
        to: '/dashboard/suppliers',
        label: 'Suppliers',
        icon: Building2,
        requiredPermission: 'suppliers.view',
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        to: '/dashboard/finance/expenses',
        label: 'Expenses',
        icon: Wallet,
        requiredPermission: 'expenses.view',
      },
      {
        to: '/dashboard/finance/expense-categories',
        label: 'Expense categories',
        icon: FolderTree,
        requiredPermission: 'expenses.view',
      },
      {
        to: '/dashboard/finance/cash-transactions',
        label: 'Cash transactions',
        icon: Banknote,
        requiredPermission: 'cash_transactions.view',
      },
    ],
  },
  {
    label: 'Customers',
    items: [
      {
        to: '/dashboard/customers',
        label: 'Customers',
        icon: Contact,
        requiredPermission: 'customers.view',
      },
    ],
  },
  {
    label: 'Insights',
    items: [
      {
        to: '/dashboard/reports',
        label: 'Reports',
        icon: BarChart3,
        requiredPermission: 'reports.view',
      },
      {
        to: '/dashboard/audit-logs',
        label: 'Audit logs',
        icon: History,
        requiredPermission: 'audit.view',
      },
      { to: '/dashboard/health', label: 'Health', icon: HeartPulse },
    ],
  },
];

const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const matchRoute = useMatchRoute();
  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.requiredPermission || user?.permissions.includes(item.requiredPermission),
    ),
  })).filter((section) => section.items.length > 0);

  return (
    <div className="bg-sidebar text-sidebar-foreground flex h-full flex-col">
      <div className="border-sidebar-border flex h-16 shrink-0 items-center border-b px-5">
        <Logo />
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto p-3" aria-label="Main navigation">
        {visibleSections.map((section) => (
          <div key={section.label} className="space-y-1">
            <p className="text-muted-foreground px-3 pt-2 pb-2 text-xs font-medium tracking-wider uppercase">
              {section.label}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = Boolean(matchRoute({ to: item.to, fuzzy: !item.exact }));

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive && 'bg-sidebar-accent text-sidebar-accent-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-sidebar-border space-y-3 border-t p-3">
        {user ? (
          <Link
            to="/dashboard/users/$userId"
            params={{ userId: user.id }}
            onClick={onNavigate}
            className="hover:bg-sidebar-accent flex items-center gap-2.5 rounded-md px-2 py-2 transition-colors"
          >
            <UserAvatar name={user.name} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{user.name}</span>
              <span className="text-muted-foreground block truncate text-xs">{user.email}</span>
            </span>
          </Link>
        ) : null}

        <div className="flex items-center justify-between px-2">
          <Badge variant={isMockApi ? 'warning' : 'secondary'} className="font-normal">
            {isMockApi ? 'Demo data' : 'Live API'}
          </Badge>
          <span className="text-muted-foreground text-[10px]">v0.2.0</span>
        </div>
      </div>
    </div>
  );
}

function pageTitle(pathname: string): string {
  const matchingItem = NAV_ITEMS.filter(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  ).sort((left, right) => right.to.length - left.to.length)[0];

  return matchingItem?.label ?? 'Dashboard';
}

export function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    if (status === 'unauthenticated') {
      void navigate({ to: '/login', replace: true });
    }
  }, [status, navigate]);

  if (status === 'loading') {
    return <FullPageLoader label="Restoring your session…" />;
  }

  if (status === 'unauthenticated') {
    return null;
  }

  return (
    <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
      <div className="min-h-svh lg:grid lg:grid-cols-[16rem_1fr]">
        <aside className="border-sidebar-border hidden border-r lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
          <SidebarContent />
        </aside>

        <SheetContent side="left" className="w-72 max-w-[85vw] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Main navigation</SheetDescription>
          </SheetHeader>
          <SidebarContent onNavigate={() => setMobileMenuOpen(false)} />
        </SheetContent>

        <div className="flex min-h-svh min-w-0 flex-col">
          <header className="bg-background/80 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-sm sm:px-6">
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-muted-foreground text-sm font-medium">
                {pageTitle(pathname)}
              </span>
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              <StoreSelector />
              <ThemeToggle />

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="Account menu">
                      <UserAvatar name={user.name} className="size-7" />
                      <span className="hidden max-w-36 truncate text-sm font-medium sm:block">
                        {user.name}
                      </span>
                      <ChevronDown className="text-muted-foreground size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    <DropdownMenuLabel className="font-normal">
                      <p className="truncate text-sm font-medium">{user.name}</p>
                      <p className="text-muted-foreground truncate text-xs">{user.email}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/users/$userId" params={{ userId: user.id }}>
                        <UserRound />
                        My profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setPasswordDialogOpen(true)}>
                      <KeyRound />
                      Change password
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        void logout();
                      }}
                    >
                      <LogOut />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-7xl">
              <Outlet />
            </div>
          </main>

          <footer className="text-muted-foreground border-t px-4 py-4 text-xs sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2">
              <span>
                © {new Date().getFullYear()} {env.VITE_APP_NAME}
              </span>
              <span className="font-mono text-[10px]">
                {isMockApi ? 'In-browser example API' : env.VITE_API_BASE_URL}
              </span>
            </div>
          </footer>
        </div>
      </div>

      <ChangePasswordDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />
    </Sheet>
  );
}
