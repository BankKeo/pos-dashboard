import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconClassName?: string;
}

export function StatCard({ title, value, description, icon: Icon, iconClassName }: StatCardProps) {
  return (
    <Card className="gap-0 py-5">
      <CardContent className="px-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-muted-foreground text-sm font-medium">{title}</p>
          <span
            className={cn(
              'bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg',
              iconClassName,
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
        <p className="text-muted-foreground mt-1 text-xs text-pretty">{description}</p>
      </CardContent>
    </Card>
  );
}
