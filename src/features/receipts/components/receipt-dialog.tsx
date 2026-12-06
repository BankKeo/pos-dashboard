import { useQuery } from '@tanstack/react-query';
import { Loader2, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { formatAmount, formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Receipt = Required<Schema<'Receipt'>>;

export function ReceiptDialog({
  saleId,
  open,
  onOpenChange,
}: {
  saleId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useQuery({
    queryKey: ['receipt', saleId],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: Receipt }>(`/receipts/${saleId}`, { signal });
      return data.data;
    },
    enabled: open && Boolean(saleId),
  });

  const receipt = query.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Receipt</DialogTitle>
          <DialogDescription>{receipt?.receiptNumber ?? 'Loading receipt…'}</DialogDescription>
        </DialogHeader>

        {query.isPending ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin" />
          </div>
        ) : query.isError ? (
          <p className="text-destructive py-8 text-center text-sm">
            {getApiErrorMessage(query.error, 'Could not load the receipt.')}
          </p>
        ) : receipt ? (
          <div className="space-y-4">
            <div className="bg-card rounded-lg border p-5 font-mono text-xs">
              <div className="mb-4 text-center">
                <p className="text-sm font-semibold">
                  {String((receipt.store as { name?: string })?.name ?? 'Store')}
                </p>
                <p className="text-muted-foreground">
                  {String((receipt.store as { address?: string })?.address ?? '')}
                </p>
                <p className="text-muted-foreground">{formatDateTime(receipt.dateTime)}</p>
                <p className="text-muted-foreground">Receipt {receipt.receiptNumber}</p>
                <p className="text-muted-foreground">Sale {receipt.saleNumber}</p>
              </div>

              <div className="space-y-1 border-y py-3">
                {receipt.items.map((item, index) => {
                  const row = item as Record<string, unknown>;
                  return (
                    <div key={String(row.id ?? index)} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {String(row.productName ?? row.name ?? 'Item')} ×{' '}
                        {String(row.quantity ?? '')}
                      </span>
                      <span>{formatAmount(row.lineTotal as string)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1 pt-3">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatAmount(receipt.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatAmount(receipt.discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span>{formatAmount(receipt.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-sm font-semibold">
                  <span>Total</span>
                  <span>{formatAmount(receipt.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid</span>
                  <span>{formatAmount(receipt.paidAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Change</span>
                  <span>{formatAmount(receipt.changeAmount)}</span>
                </div>
              </div>

              <div className="mt-3 space-y-1 border-t pt-3">
                {receipt.payments.map((payment, index) => (
                  <div key={payment.id ?? index} className="flex justify-between gap-3">
                    <span>{payment.method?.replaceAll('_', ' ') ?? 'Payment'}</span>
                    <span>{formatAmount(payment.amount)}</span>
                  </div>
                ))}
              </div>

              {receipt.footer ? (
                <p className="text-muted-foreground mt-4 text-center">{receipt.footer}</p>
              ) : null}
            </div>

            <Button onClick={() => window.print()} className="w-full">
              <Printer />
              Print receipt
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
