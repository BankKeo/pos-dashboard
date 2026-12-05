import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatNumber } from '@/lib/utils';
import type { RoleBreakdown } from '../types/dashboard';

export function RoleDistribution({ breakdown }: { breakdown: RoleBreakdown[] }) {
  const max = Math.max(1, ...breakdown.map((entry) => entry.count));

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Team composition</CardTitle>
        <CardDescription>How staff are distributed across roles.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {breakdown.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No roles have been assigned yet.
          </p>
        ) : (
          breakdown.map((entry) => (
            <div key={entry.roleId} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium">{entry.roleName}</span>
                  <span className="text-muted-foreground shrink-0 font-mono text-[10px]">
                    {entry.roleCode}
                  </span>
                </span>
                <span className="text-muted-foreground shrink-0">{formatNumber(entry.count)}</span>
              </div>
              <div className="bg-muted h-2 overflow-hidden rounded-full">
                <div
                  className={cn('bg-primary h-full rounded-full transition-all')}
                  style={{ width: `${Math.max(4, Math.round((entry.count / max) * 100))}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
