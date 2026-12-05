import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn, getInitials } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  className?: string;
}

export function UserAvatar({ name, className }: UserAvatarProps) {
  return (
    <Avatar className={cn('border-border/60 size-9 border', className)}>
      <AvatarFallback aria-label={name}>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
