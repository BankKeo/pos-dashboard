import { useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getApiErrorMessage } from '@/lib/api-error';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatQuantity } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';
import type { SaleDetail } from '@/features/sales/types';

type Refund = Required<Schema<'Refund'>>;

const refundsApi = createResourceApi<Refund>('/refunds');

const PAYMENT_METHODS = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Card', value: 'CARD' },
  { label: 'Bank transfer', value: 'BANK_TRANSFER' },
  { label: 'QR payment', value: 'QR_PAYMENT' },
  { label: 'Other', value: 'OTHER' },
];

export function RefundDialog({
  sale,
  open,
  onOpenChange,
  onCreated,
}: {
  sale: SaleDetail | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [restock, setRestock] = useState<Record<string, boolean>>({});

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!sale) throw new Error('No sale selected');
      if (!reason.trim()) throw new Error('Refund reason is required');

      const items = sale.items
        .map((item) => ({
          saleItemId: item.id,
          quantity: quantities[item.id] ?? '',
          restock: restock[item.id] ?? true,
        }))
        .filter((item) => Number(item.quantity) > 0);

      if (items.length === 0) throw new Error('Enter a refund quantity for at least one item');

      await refundsApi.create({
        saleId: sale.id,
        reason,
        paymentMethod,
        items,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['refunds'] });
      await queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Refund created as draft');
      setReason('');
      setQuantities({});
      onOpenChange(false);
      onCreated?.();
    },
    onError: (error) => {
      toast.error('Could not create refund', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New refund</DialogTitle>
          <DialogDescription>
            {sale ? `${sale.saleNumber} · ${formatAmount(sale.totalAmount)}` : 'Select a sale'}
          </DialogDescription>
        </DialogHeader>

        {sale ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Payment method</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger aria-label="Payment method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method.value} value={method.value}>
                        {method.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="refund-reason">Reason</Label>
                <Input
                  id="refund-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Damaged, wrong item…"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Items</Label>
              {sale.items.map((item) => {
                const outstanding = Number(item.quantity) - Number(item.refundedQuantity);

                return (
                  <div
                    key={item.id}
                    className="grid items-center gap-3 rounded-md border p-2 sm:grid-cols-[1fr_100px_110px_100px]"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.productName}</p>
                      <p className="text-muted-foreground text-xs">
                        Sold {formatQuantity(item.quantity)} · Refunded{' '}
                        {formatQuantity(item.refundedQuantity)} · Remaining{' '}
                        {formatQuantity(outstanding)}
                      </p>
                    </div>
                    <Input
                      type="number"
                      step="0.0001"
                      min="0"
                      max={outstanding}
                      value={quantities[item.id] ?? ''}
                      onChange={(event) =>
                        setQuantities((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      aria-label={`Refund quantity for ${item.productName}`}
                    />
                    <label className="flex items-center gap-2 text-xs">
                      <Checkbox
                        checked={restock[item.id] ?? true}
                        onCheckedChange={(checked) =>
                          setRestock((current) => ({
                            ...current,
                            [item.id]: checked === true,
                          }))
                        }
                      />
                      Restock
                    </label>
                    <p className="text-muted-foreground text-right text-xs">
                      {formatAmount(item.lineTotal)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Create refund draft
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
