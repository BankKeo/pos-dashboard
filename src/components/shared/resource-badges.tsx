import { Badge } from '@/components/ui/badge';
import type { ResourceFilter } from '@/components/shared/resource-page';

export function ActiveStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? 'success' : 'secondary'}>{isActive ? 'Active' : 'Inactive'}</Badge>
  );
}

export const ACTIVE_FILTER: ResourceFilter = {
  key: 'isActive',
  label: 'status',
  allLabel: 'All statuses',
  options: [
    { label: 'Active', value: 'true' },
    { label: 'Inactive', value: 'false' },
  ],
};
