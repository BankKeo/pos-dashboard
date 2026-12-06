import { ShieldX } from 'lucide-react';

import { EmptyState } from '@/components/shared/empty-state';

export function UnauthorizedState({
  title = 'Access denied',
  description = 'Your role does not include permission to view this page.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <EmptyState icon={ShieldX} title={title} description={description} className="min-h-[50vh]" />
  );
}
