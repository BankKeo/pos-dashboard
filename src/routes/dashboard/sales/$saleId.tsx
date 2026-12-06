import { createFileRoute } from '@tanstack/react-router';

import { SaleDetailPage } from '@/features/sales/components/sale-detail-page';

export const Route = createFileRoute('/dashboard/sales/$saleId')({
  component: SaleDetailRoute,
});

function SaleDetailRoute() {
  const { saleId } = Route.useParams();

  return <SaleDetailPage saleId={saleId} />;
}
