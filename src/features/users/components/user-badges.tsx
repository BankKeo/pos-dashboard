import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { UserRole } from '../types/user';

export function UserStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? 'success' : 'secondary'} className="gap-1.5">
      <span
        className={cn(
          'size-1.5 rounded-full',
          isActive ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-muted-foreground/50',
        )}
        aria-hidden="true"
      />
      {isActive ? 'Active' : 'Inactive'}
    </Badge>
  );
}

export function UserRoleBadges({ roles, limit }: { roles: UserRole[]; limit?: number }) {
  const visibleRoles = typeof limit === 'number' ? roles.slice(0, limit) : roles;
  const hiddenCount = roles.length - visibleRoles.length;

  if (roles.length === 0) {
    return <span className="text-muted-foreground text-xs">No roles</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visibleRoles.map((role) => (
        <Badge key={role.id} variant="outline" className="font-normal">
          {role.name}
        </Badge>
      ))}
      {hiddenCount > 0 ? (
        <Badge variant="secondary" className="font-normal">
          +{hiddenCount}
        </Badge>
      ) : null}
    </div>
  );
}
