import { Badge } from '@/components/ui/badge';
import type { VariantProps } from 'class-variance-authority';
import type { badgeVariants } from '@/components/ui/badge';

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  COMPLETED: 'success',
  RECEIVED: 'success',
  OPEN: 'success',
  ON_HOLD: 'warning',
  PENDING: 'warning',
  DRAFT: 'secondary',
  IN_PROGRESS: 'warning',
  IN_TRANSIT: 'warning',
  PARTIALLY_RECEIVED: 'warning',
  PARTIALLY_REFUNDED: 'warning',
  CLOSED: 'secondary',
  CANCELLED: 'destructive',
  VOIDED: 'destructive',
  FAILED: 'destructive',
  REFUNDED: 'outline',
  RESUMED: 'secondary',
};

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const label = normalized
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^\w/, (character) => character.toUpperCase());

  return <Badge variant={STATUS_VARIANTS[normalized] ?? 'outline'}>{label}</Badge>;
}
