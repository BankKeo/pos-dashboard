import { Coffee } from 'lucide-react';

import { env } from '@/app/config/env';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}

export function Logo({ className, compact = false, inverted = false }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg shadow-sm',
          inverted
            ? 'bg-primary-foreground/15 text-primary-foreground'
            : 'bg-primary text-primary-foreground',
        )}
      >
        <Coffee className="size-5" aria-hidden="true" />
      </div>
      {!compact ? (
        <div className="min-w-0 leading-tight">
          <p
            className={cn(
              'truncate text-sm font-semibold tracking-tight',
              inverted ? 'text-primary-foreground' : 'text-foreground',
            )}
          >
            {env.VITE_APP_NAME}
          </p>
          <p
            className={cn(
              'truncate text-xs',
              inverted ? 'text-primary-foreground/70' : 'text-muted-foreground',
            )}
          >
            Admin console
          </p>
        </div>
      ) : null}
    </div>
  );
}
