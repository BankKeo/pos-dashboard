import type { LucideIcon } from 'lucide-react';
import { KeyRound, LogIn, Pencil, Trash2, UserPlus } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatRelative } from '@/lib/utils';
import type { DashboardActivity, DashboardActivityType } from '../types/dashboard';

const ACTIVITY_META: Record<DashboardActivityType, { icon: LucideIcon; className: string }> = {
  'user.created': {
    icon: UserPlus,
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  'user.updated': {
    icon: Pencil,
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  'user.deleted': {
    icon: Trash2,
    className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  'auth.login': {
    icon: LogIn,
    className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  'auth.password_changed': {
    icon: KeyRound,
    className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
};

export function RecentActivity({ activity }: { activity: DashboardActivity[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>The latest changes across the admin console.</CardDescription>
      </CardHeader>
      <CardContent>
        {activity.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y">
            {activity.map((item) => {
              const meta = ACTIVITY_META[item.type];
              const Icon = meta.icon;

              return (
                <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                      meta.className,
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm text-pretty">{item.message}</p>
                    <p className="text-muted-foreground text-xs">
                      {item.actorName} · {formatRelative(item.timestamp)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
