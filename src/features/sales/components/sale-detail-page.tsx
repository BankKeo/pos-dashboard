import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Loader2, Printer, ReceiptText, Undo2 } from 'lucide-react';
import { toast } from 'sonner';

import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { ReceiptDialog } from '@/features/receipts/components/receipt-dialog';
import { RefundDialog } from '@/features/refunds/components/refund-dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatAmount, formatDateTime, formatQuantity } from '@/lib/utils';
import { salesApi, voidSale } from '../api';

export function SaleDetailPage({ saleId }: { saleId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const saleQuery = useQuery({
    queryKey: ['sales', 'detail', saleId],
    queryFn: ({ signal }) => salesApi.detail(saleId, signal),
  });

  const voidMutation = useMutation({
    mutationFn: () => voidSale(saleId, voidReason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Sale voided');
      setVoidOpen(false);
      setVoidReason('');
    },
    onError: (error) => {
      toast.error('Could not void sale', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const canVoid = user?.permissions.includes('sales.void') ?? false;
  const canRefund = user?.permissions.includes('refunds.create') ?? false;
  const canReceipt = user?.permissions.includes('receipts.view') ?? false;

  if (saleQuery.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (saleQuery.isError || !saleQuery.data) {
    return (
      <ErrorState
        title="Could not load sale"
        message={getApiErrorMessage(saleQuery.error)}
        onRetry={() => void saleQuery.refetch()}
        action={
          <Button variant="outline" asChild>
            <Link to="/dashboard/sales">
              <ArrowLeft />
              Back to sales
            </Link>
          </Button>
        }
      />
    );
  }

  const sale = saleQuery.data;
  const refundable = ['COMPLETED', 'PARTIALLY_REFUNDED'].includes(sale.status);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
        <Link to="/dashboard/sales">
          <ArrowLeft />
          Back to sales
        </Link>
      </Button>

      <PageHeader
        title={sale.saleNumber}
        description={`${formatDateTime(sale.soldAt ?? sale.createdAt)} · ${
          sale.customer?.name ?? 'Walk-in customer'
        }`}
        actions={
          <div className="flex flex-wrap gap-2">
            {canReceipt ? (
              <Button variant="outline" onClick={() => setReceiptOpen(true)}>
                <Printer />
                Receipt
              </Button>
            ) : null}
            {refundable && canRefund ? (
              <Button variant="outline" onClick={() => setRefundOpen(true)}>
                <ReceiptText />
                Refund
              </Button>
            ) : null}
            {sale.status === 'COMPLETED' && canVoid ? (
              <Button variant="destructive" onClick={() => setVoidOpen(true)}>
                <Undo2 />
                Void sale
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Sale summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={sale.status} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Store</span>
              <span>{sale.store?.name ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Register</span>
              <span>{sale.register?.name ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Cashier</span>
              <span>{sale.cashier?.name ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Customer</span>
              <span>{sale.customer?.name ?? 'Walk-in'}</span>
            </div>
            {sale.note ? (
              <div>
                <p className="text-muted-foreground">Note</p>
                <p>{sale.note}</p>
              </div>
            ) : null}
            {sale.voidReason ? (
              <div>
                <p className="text-muted-foreground">Void reason</p>
                <p>{sale.voidReason}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Product</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit price</TableHead>
                  <TableHead className="text-right">Discount</TableHead>
                  <TableHead className="text-right">Tax</TableHead>
                  <TableHead className="pr-6 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-6">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-muted-foreground font-mono text-xs">{item.sku}</p>
                    </TableCell>
                    <TableCell className="text-right">{formatQuantity(item.quantity)}</TableCell>
                    <TableCell className="text-right">{formatAmount(item.unitPrice)}</TableCell>
                    <TableCell className="text-right">
                      {formatAmount(item.discountAmount)}
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(item.taxAmount)}</TableCell>
                    <TableCell className="pr-6 text-right">
                      {formatAmount(item.lineTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="ml-auto w-full max-w-sm space-y-2 px-6 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatAmount(sale.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span>-{formatAmount(sale.discountAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatAmount(sale.taxAmount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{formatAmount(sale.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid</span>
                <span>{formatAmount(sale.paidAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Change</span>
                <span>{formatAmount(sale.changeAmount)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sale.payments.length === 0 ? (
              <p className="text-muted-foreground text-sm">No payments recorded.</p>
            ) : (
              sale.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {payment.method?.replaceAll('_', ' ') ?? 'Payment'}
                    </p>
                    <p className="text-muted-foreground text-xs">{payment.paymentNumber}</p>
                  </div>
                  <div className="text-right">
                    <p>{formatAmount(payment.amount)}</p>
                    <StatusBadge status={payment.status ?? 'PENDING'} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Refunds</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(sale.refunds ?? []).length === 0 ? (
              <p className="text-muted-foreground text-sm">No refunds for this sale.</p>
            ) : (
              sale.refunds?.map((refund) => (
                <div
                  key={refund.id}
                  className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{refund.refundNumber}</p>
                    <p className="text-muted-foreground text-xs">{refund.status}</p>
                  </div>
                  <p>{formatAmount(refund.refundAmount)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <ReceiptDialog saleId={saleId} open={receiptOpen} onOpenChange={setReceiptOpen} />
      <RefundDialog
        key={sale.id}
        sale={sale}
        open={refundOpen}
        onOpenChange={setRefundOpen}
        onCreated={() => void saleQuery.refetch()}
      />

      <Dialog open={voidOpen} onOpenChange={setVoidOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Void sale</DialogTitle>
            <DialogDescription>
              Voiding restores stock and refunds recorded payments. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="detail-void-reason">Reason</Label>
            <Input
              id="detail-void-reason"
              value={voidReason}
              onChange={(event) => setVoidReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => voidMutation.mutate()}
              disabled={voidMutation.isPending}
            >
              {voidMutation.isPending ? <Loader2 className="animate-spin" /> : null}
              Void sale
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
