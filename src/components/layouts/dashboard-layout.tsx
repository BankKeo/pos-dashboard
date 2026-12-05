import { useEffect, useState } from 'react';

import { Link, Outlet, useMatchRoute, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  Users,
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
import { cn } from '@/lib/utils';

interface NavItem {
  to: '/dashboard' | '/dashboard/users';
  label: string;
  icon: LucideIcon;
  exact: boolean;
  requiredPermission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  {
    to: '/dashboard/users',
    label: 'Users',
    icon: Users,
    exact: false,
    requiredPermission: 'users.view',
  },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const matchRoute = useMatchRoute();
  const navItems = NAV_ITEMS.filter(
    (item) => !item.requiredPermission || user?.permissions.includes(item.requiredPermission),
  );

  return (
    <div className="bg-sidebar text-sidebar-foreground flex h-full flex-col">
      <div className="border-sidebar-border flex h-16 shrink-0 items-center border-b px-5">
        <Logo />
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        <p className="text-muted-foreground px-3 pt-2 pb-2 text-xs font-medium tracking-wider uppercase">
          Workspace
        </p>
        {navItems.map((item) => {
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
          <span className="text-muted-foreground text-[10px]">v0.1.0</span>
        </div>
      </div>
    </div>
  );
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/dashboard/users')) {
    return 'Users';
  }

  return 'Overview';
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
