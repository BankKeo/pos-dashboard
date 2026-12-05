import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function AppLayout({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('bg-background min-h-svh', className)}>{children}</div>;
}
