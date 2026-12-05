import type { ReactNode } from 'react';

import { env } from '@/app/config/env';
import { Logo } from '@/components/shared/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Gauge, ShieldCheck, Users } from 'lucide-react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="bg-primary text-primary-foreground relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
        <div
          className="bg-primary-foreground/10 pointer-events-none absolute -top-24 -right-24 size-96 rounded-full blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-black/10 blur-3xl"
          aria-hidden="true"
        />

        <Logo inverted className="relative z-10" />

        <div className="relative z-10 max-w-md space-y-8">
          <div className="space-y-4">
            <p className="text-primary-foreground/70 text-sm font-medium tracking-[0.2em] uppercase">
              Coffee POS
            </p>
            <h2 className="text-4xl font-semibold tracking-tight text-balance">
              Run every shift with clarity and control.
            </h2>
            <p className="text-primary-foreground/80 text-base text-pretty">
              Manage staff access, roles and store assignments from one calm, focused admin
              workspace.
            </p>
          </div>

          <ul className="space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="bg-primary-foreground/10 mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                <Users className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-medium">Team management</span>
                <span className="text-primary-foreground/70">
                  Invite cashiers, managers and admins with the right roles.
                </span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-primary-foreground/10 mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-medium">Permission-aware access</span>
                <span className="text-primary-foreground/70">
                  Every action is backed by role-based access control.
                </span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-primary-foreground/10 mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                <Gauge className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-medium">Operational insight</span>
                <span className="text-primary-foreground/70">
                  Keep an eye on team activity from the dashboard.
                </span>
              </span>
            </li>
          </ul>
        </div>

        <p className="text-primary-foreground/60 relative z-10 text-xs">
          © {new Date().getFullYear()} {env.VITE_APP_NAME}. All rights reserved.
        </p>
      </div>

      <div className="flex min-h-svh flex-col">
        <header className="flex items-center justify-between p-6">
          <Logo className="lg:hidden" />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-6 pb-12">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="text-muted-foreground px-6 pb-6 text-center text-xs">
          Need help? Contact your store administrator.
        </footer>
      </div>
    </div>
  );
}
