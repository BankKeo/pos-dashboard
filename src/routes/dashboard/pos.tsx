import { createFileRoute } from '@tanstack/react-router';

import { PosPage } from '@/features/pos';

export const Route = createFileRoute('/dashboard/pos')({
  validateSearch: (search: Record<string, unknown>) => ({
    heldSaleId: typeof search.heldSaleId === 'string' ? search.heldSaleId : undefined,
  }),
  component: PosRoute,
});

function PosRoute() {
  const { heldSaleId } = Route.useSearch();

  return <PosPage heldSaleId={heldSaleId} />;
}
