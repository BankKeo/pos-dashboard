import { useEffect, useMemo, useRef, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Banknote,
  CreditCard,
  Loader2,
  Minus,
  Pause,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { ReceiptDialog } from '@/features/receipts/components/receipt-dialog';
import type { SaleDetail } from '@/features/sales/types';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useCustomerOptions, useRegisterOptions } from '@/hooks/use-resource-options';
import { getApiErrorMessage, getApiErrorStatus } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn, formatAmount } from '@/lib/utils';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Schema } from '@/types/api-schema';

type Product = Required<Schema<'Product'>> & {
  tax?: {
    id: string;
    name: string;
    code: string;
    rate: string;
    type: 'PERCENTAGE' | 'FIXED';
    isInclusive: boolean;
  } | null;
  category?: { id: string; name: string; code: string } | null;
};
type Category = Required<Schema<'Category'>>;
type Discount = Required<Schema<'Discount'>>;
type Shift = Required<Schema<'Shift'>>;
type HeldSale = Required<Schema<'HeldSale'>> & {
  items: Array<{ productId: string; quantity: string }>;
  customerId?: string | null;
  note?: string | null;
};

interface CartItem {
  product: Product;
  quantity: number;
}

interface PaymentLine {
  method: 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'QR_PAYMENT' | 'OTHER';
  amount: string;
  referenceNumber: string;
  confirmed: boolean;
}

const PAYMENT_METHODS = [
  { label: 'Cash', value: 'CASH', icon: Banknote },
  { label: 'Card', value: 'CARD', icon: CreditCard },
  { label: 'Bank transfer', value: 'BANK_TRANSFER', icon: Wallet },
  { label: 'QR payment', value: 'QR_PAYMENT', icon: QrCode },
  { label: 'Other', value: 'OTHER', icon: CreditCard },
];

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function PosPage({ heldSaleId }: { heldSaleId?: string }) {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const queryClient = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState('walkin');
  const [note, setNote] = useState('');
  const [discountMode, setDiscountMode] = useState<'none' | 'code' | 'amount'>('none');
  const [discountCode, setDiscountCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payments, setPayments] = useState<PaymentLine[]>([
    { method: 'CASH', amount: '', referenceNumber: '', confirmed: false },
  ]);
  const [checkoutKey, setCheckoutKey] = useState(() => crypto.randomUUID());
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null);
  const [registerId, setRegisterId] = useState('');
  const [openingCash, setOpeningCash] = useState('0');
  const [cartOpen, setCartOpen] = useState(false);
  const [resumedHeldSaleId, setResumedHeldSaleId] = useState<string | undefined>(undefined);
  const debouncedSearch = useDebouncedValue(search, 250);
  const permissions = user?.permissions ?? [];
  const canSell = permissions.includes('sales.create');
  const canCompleteSale = permissions.includes('sales.complete');
  const canProcessPayment = permissions.includes('payments.process');
  const canManualDiscount =
    permissions.includes('discounts.apply') || permissions.includes('discounts.approve');
  const canHold = permissions.includes('sales.create');

  const registers = useRegisterOptions(selectedStoreId, canSell);
  const customers = useCustomerOptions(canSell);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'options', 'pos'],
    queryFn: ({ signal }) =>
      api
        .get<PaginatedResponse<Category>>('/categories', {
          params: { page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc', isActive: 'true' },
          signal,
        })
        .then((response) => response.data.data),
    staleTime: 5 * 60_000,
    enabled: canSell,
  });

  const productsQuery = useQuery({
    queryKey: ['pos', 'products', debouncedSearch, categoryId],
    queryFn: ({ signal }) =>
      api
        .get<PaginatedResponse<Product>>('/products', {
          params: {
            page: 1,
            limit: 100,
            sortBy: 'name',
            sortOrder: 'asc',
            isActive: 'true',
            search: debouncedSearch.trim() || undefined,
            categoryId: categoryId || undefined,
          },
          signal,
        })
        .then((response) => response.data.data),
    staleTime: 15_000,
    enabled: canSell,
  });

  const shiftQuery = useQuery({
    queryKey: ['shifts', 'current'],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: Shift }>('/shifts/current', { signal });
      return data.data;
    },
    retry: false,
    enabled: canSell,
  });

  const currentShift = shiftQuery.data;
  const selectedRegisterId = registerId || currentShift?.registerId || '';
  const shiftMissing = getApiErrorStatus(shiftQuery.error) === 404;
  const discountQuery = useQuery({
    queryKey: ['pos', 'discount', discountCode],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<PaginatedResponse<Discount>>('/discounts', {
        params: { page: 1, limit: 20, search: discountCode, isActive: 'true' },
        signal,
      });
      return (
        data.data.find(
          (discount) => discount.code.toLowerCase() === discountCode.trim().toLowerCase(),
        ) ?? null
      );
    },
    enabled: canSell && discountMode === 'code' && discountCode.trim().length > 0,
  });

  const heldSaleQuery = useQuery({
    queryKey: ['held-sales', 'detail', heldSaleId],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: HeldSale }>(`/held-sales/${heldSaleId}`, { signal });
      return data.data;
    },
    enabled: Boolean(heldSaleId) && canSell,
  });

  useEffect(() => {
    if (!heldSaleQuery.data) {
      return;
    }

    const loadHeldSale = async () => {
      const held = heldSaleQuery.data!;
      const items = await Promise.all(
        held.items.map(async (item) => {
          const existing = productsQuery.data?.find((product) => product.id === item.productId);
          if (existing) {
            return { product: existing, quantity: Number(item.quantity) };
          }

          try {
            const { data } = await api.get<ApiResponse<Product>>(`/products/${item.productId}`);
            return { product: data.data, quantity: Number(item.quantity) };
          } catch {
            return null;
          }
        }),
      );

      setCart(
        items.filter((item): item is { product: Product; quantity: number } => item !== null),
      );
      setCustomerId(held.customerId ?? 'walkin');
      setNote(held.note ?? '');
      setResumedHeldSaleId(held.id);
      toast.success('Held sale loaded into the cart');
    };

    void loadHeldSale();
    // Load only when the held sale changes; product lookup is a one-time hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heldSaleQuery.data]);

  const openShift = useMutation({
    mutationFn: async () => {
      if (!selectedRegisterId) throw new Error('Select a register');
      await api.post('/shifts/open', {
        registerId: selectedRegisterId,
        openingCash: openingCash || '0',
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['shifts'] });
      await shiftQuery.refetch();
      toast.success('Shift opened');
    },
    onError: (error) => {
      toast.error('Could not open shift', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const codeDiscount = discountQuery.data;
  const manualDiscountValue = discountMode === 'amount' ? Number(manualDiscount || 0) : 0;
  const estimatedDiscount = useMemo(() => {
    if (discountMode === 'amount') {
      return Math.max(0, manualDiscountValue);
    }

    if (discountMode === 'code' && codeDiscount) {
      const subtotal = cart.reduce(
        (sum, item) => sum + Number(item.product.sellingPrice) * item.quantity,
        0,
      );

      if (codeDiscount.minPurchaseAmount && subtotal < Number(codeDiscount.minPurchaseAmount)) {
        return 0;
      }

      const raw =
        codeDiscount.type === 'PERCENTAGE'
          ? (subtotal * Number(codeDiscount.value)) / 100
          : Number(codeDiscount.value);
      const capped =
        codeDiscount.maxDiscountAmount !== null &&
        codeDiscount.maxDiscountAmount !== undefined &&
        raw > Number(codeDiscount.maxDiscountAmount)
          ? Number(codeDiscount.maxDiscountAmount)
          : raw;

      return Math.max(0, Math.min(subtotal, capped));
    }

    return 0;
  }, [cart, codeDiscount, discountMode, manualDiscountValue]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, item) => sum + Number(item.product.sellingPrice) * item.quantity,
      0,
    );
    const discount = Math.min(subtotal, Math.max(0, estimatedDiscount));
    let tax = 0;
    let total = 0;

    for (const item of cart) {
      const line = Number(item.product.sellingPrice) * item.quantity;
      const discountShare = subtotal > 0 ? discount * (line / subtotal) : 0;
      const discounted = Math.max(0, line - discountShare);
      const taxRule = item.product.tax;
      let lineTax = 0;
      let lineTotal = discounted;

      if (taxRule) {
        const rate = Number(taxRule.rate);

        if (taxRule.type === 'PERCENTAGE') {
          if (taxRule.isInclusive) {
            lineTax = discounted - discounted / (1 + rate / 100);
          } else {
            lineTax = discounted * (rate / 100);
            lineTotal = discounted + lineTax;
          }
        } else {
          lineTax = rate * item.quantity;
          if (!taxRule.isInclusive) {
            lineTotal = discounted + lineTax;
          }
        }
      }

      tax += lineTax;
      total += lineTotal;
    }

    return {
      subtotal: round(subtotal),
      discount: round(discount),
      tax: round(tax),
      total: round(total),
    };
  }, [cart, estimatedDiscount]);

  const cartQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const paymentTotal = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const cashPaid = payments
    .filter((payment) => payment.method === 'CASH')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const change = Math.max(0, paymentTotal - totals.total);

  const addProduct = (product: Product) => {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [...current, { product, quantity: 1 }];
    });
    setSearch('');
    searchRef.current?.focus();
  };

  const handleScannerEnter = () => {
    const value = search.trim().toLowerCase();
    if (!value) return;

    const products = productsQuery.data ?? [];
    const exact = products.find(
      (product) => product.barcode?.toLowerCase() === value || product.sku.toLowerCase() === value,
    );

    if (exact) {
      addProduct(exact);
      return;
    }

    if (products.length === 1) {
      addProduct(products[0]);
      setSearch('');
      return;
    }

    toast.error('Product not found', {
      description: `No barcode or SKU matched “${search.trim()}”.`,
    });
  };

  const clearCart = () => {
    setCart([]);
    setNote('');
    setDiscountMode('none');
    setDiscountCode('');
    setManualDiscount('');
    setCustomerId('walkin');
    setResumedHeldSaleId(undefined);
    setCheckoutKey(crypto.randomUUID());
    setCartOpen(false);
  };

  const openPayment = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (!currentShift) {
      toast.error('Open a shift before checkout');
      return;
    }

    if (!canCompleteSale || !canProcessPayment) {
      toast.error('You do not have permission to complete sales');
      return;
    }

    setPayments([
      {
        method: 'CASH',
        amount: totals.total.toFixed(2),
        referenceNumber: '',
        confirmed: false,
      },
    ]);
    setCheckoutKey(crypto.randomUUID());
    setCartOpen(false);
    setPaymentOpen(true);
  };

  const handleCharge = () => {
    openPayment();
  };

  const createSale = useMutation({
    mutationFn: async () => {
      if (!currentShift) throw new Error('An open shift is required');
      if (payments.some((payment) => Number(payment.amount || 0) <= 0)) {
        throw new Error('Every payment line needs an amount');
      }
      if (
        payments.some(
          (payment) =>
            ['BANK_TRANSFER', 'QR_PAYMENT'].includes(payment.method) &&
            (!payment.confirmed || !payment.referenceNumber.trim()),
        )
      ) {
        throw new Error('Bank transfer and QR payments require a confirmed reference number');
      }
      if (paymentTotal < totals.total) {
        throw new Error('Payment total is less than the sale total');
      }
      if (change > 0 && cashPaid < change) {
        throw new Error('Cash received is not enough to provide change');
      }

      const payload = {
        storeId: selectedStoreId,
        registerId: currentShift.registerId,
        customerId: customerId === 'walkin' ? null : customerId,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: String(item.quantity),
        })),
        payments: payments.map((payment) => ({
          method: payment.method,
          amount: payment.amount,
          referenceNumber: payment.referenceNumber || undefined,
          confirmed: payment.confirmed,
        })),
        ...(discountMode === 'code' && discountCode
          ? { discountCode }
          : discountMode === 'amount' && manualDiscountValue > 0
            ? { discountAmount: String(manualDiscountValue) }
            : {}),
        note: note || undefined,
        idempotencyKey: checkoutKey,
        heldSaleId: resumedHeldSaleId,
      };

      const { data } = await api.post<ApiResponse<SaleDetail>>('/sales', payload);
      return data.data;
    },
    onSuccess: async (sale) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sales'] }),
        queryClient.invalidateQueries({ queryKey: ['inventory'] }),
        queryClient.invalidateQueries({ queryKey: ['held-sales'] }),
        queryClient.invalidateQueries({ queryKey: ['shifts'] }),
      ]);
      setPaymentOpen(false);
      setCartOpen(false);
      setReceiptSaleId(sale.id);
      clearCart();
      toast.success('Sale completed', { description: sale.saleNumber });
    },
    onError: (error) => {
      toast.error('Checkout failed', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const holdSale = useMutation({
    mutationFn: async () => {
      if (!currentShift) throw new Error('An open shift is required');
      if (cart.length === 0) throw new Error('Cart is empty');

      await api.post('/held-sales', {
        storeId: selectedStoreId,
        registerId: currentShift.registerId,
        customerId: customerId === 'walkin' ? null : customerId,
        note: note || undefined,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: String(item.quantity),
        })),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['held-sales'] });
      toast.success('Sale held');
      clearCart();
    },
    onError: (error) => {
      toast.error('Could not hold sale', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  if (!canSell) {
    return <UnauthorizedState title="POS access required" />;
  }

  const categories = categoriesQuery.data ?? [];
  const products = productsQuery.data ?? [];

  const renderCart = (variant: 'desktop' | 'sheet') => (
    <Card
      className={cn(
        'h-fit',
        variant === 'desktop' ? 'xl:sticky xl:top-20' : 'border-0 py-0 shadow-none',
      )}
    >
      <CardHeader
        className={cn(
          'flex flex-row items-center justify-between space-y-0',
          variant === 'sheet' && 'pr-12',
        )}
      >
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="size-4" />
          Cart
          <Badge variant="secondary">{cart.length}</Badge>
        </CardTitle>
        {cart.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={clearCart}>
            <Trash2 />
            Clear
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {cart.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Scan or tap a product to start a sale.
          </p>
        ) : (
          <div
            className={cn(
              'space-y-2 overflow-y-auto',
              variant === 'sheet' ? 'max-h-[40svh]' : 'max-h-[38vh]',
            )}
          >
            {cart.map((item) => (
              <div key={item.product.id} className="rounded-lg border p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.product.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {formatAmount(item.product.sellingPrice)} each
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${item.product.name}`}
                    onClick={() =>
                      setCart((current) =>
                        current.filter((entry) => entry.product.id !== item.product.id),
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Decrease quantity"
                      onClick={() =>
                        setCart((current) =>
                          current
                            .map((entry) =>
                              entry.product.id === item.product.id
                                ? { ...entry, quantity: entry.quantity - 1 }
                                : entry,
                            )
                            .filter((entry) => entry.quantity > 0),
                        )
                      }
                    >
                      <Minus />
                    </Button>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={item.quantity}
                      onChange={(event) =>
                        setCart((current) =>
                          current
                            .map((entry) =>
                              entry.product.id === item.product.id
                                ? {
                                    ...entry,
                                    quantity: Math.max(0, Number(event.target.value)),
                                  }
                                : entry,
                            )
                            .filter((entry) => entry.quantity > 0),
                        )
                      }
                      className="h-8 w-14 text-center"
                      aria-label={`Quantity for ${item.product.name}`}
                    />
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Increase quantity"
                      onClick={() =>
                        setCart((current) =>
                          current.map((entry) =>
                            entry.product.id === item.product.id
                              ? { ...entry, quantity: entry.quantity + 1 }
                              : entry,
                          ),
                        )
                      }
                    >
                      <Plus />
                    </Button>
                  </div>
                  <p className="text-sm font-medium">
                    {formatAmount(Number(item.product.sellingPrice) * item.quantity)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walkin">Walk-in customer</SelectItem>
                {customers.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Discount</Label>
            <Select
              value={discountMode}
              onValueChange={(value) => setDiscountMode(value as 'none' | 'code' | 'amount')}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No discount</SelectItem>
                <SelectItem value="code">Discount code</SelectItem>
                {canManualDiscount ? <SelectItem value="amount">Manual amount</SelectItem> : null}
              </SelectContent>
            </Select>
          </div>
          {discountMode === 'code' ? (
            <div className="space-y-1.5 sm:col-span-2">
              <Input
                value={discountCode}
                onChange={(event) => setDiscountCode(event.target.value.toUpperCase())}
                placeholder="Enter discount code"
                aria-label="Discount code"
              />
              {discountCode && discountQuery.isSuccess && !codeDiscount ? (
                <p className="text-destructive text-xs">Code not found or inactive.</p>
              ) : null}
              {codeDiscount ? (
                <p className="text-muted-foreground text-xs">
                  {codeDiscount.name}:{' '}
                  {codeDiscount.type === 'PERCENTAGE'
                    ? `${codeDiscount.value}% off`
                    : `${formatAmount(codeDiscount.value)} off`}
                </p>
              ) : null}
            </div>
          ) : null}
          {discountMode === 'amount' && canManualDiscount ? (
            <div className="space-y-1.5 sm:col-span-2">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={manualDiscount}
                onChange={(event) => setManualDiscount(event.target.value)}
                placeholder="Discount amount"
                aria-label="Manual discount amount"
              />
            </div>
          ) : null}
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatAmount(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Discount</span>
            <span>-{formatAmount(totals.discount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (estimated)</span>
            <span>{formatAmount(totals.tax)}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatAmount(totals.total)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Order note (optional)"
            aria-label="Order note"
          />
        </div>

        <div className="grid gap-2">
          <Button
            size="lg"
            className="h-12 text-base"
            onClick={handleCharge}
            disabled={cart.length === 0 || !currentShift}
          >
            Charge {formatAmount(totals.total)}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={() => holdSale.mutate()}
              disabled={cart.length === 0 || !currentShift || !canHold || holdSale.isPending}
            >
              <Pause />
              Hold sale
            </Button>
            <Button variant="outline" onClick={clearCart} disabled={cart.length === 0}>
              Clear cart
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className={cn('space-y-4', cart.length > 0 && 'pb-24 xl:pb-0')}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Point of Sale</h1>
          <p className="text-muted-foreground text-sm">
            Scan barcodes or search products to build a cart.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {currentShift ? (
            <>
              <Badge variant="success">Shift open</Badge>
              <span className="text-muted-foreground text-xs">
                {currentShift.register?.name ?? 'Register'} · opened{' '}
                {formatAmount(currentShift.openingCash)}
              </span>
            </>
          ) : (
            <Badge variant="warning">No open shift</Badge>
          )}
        </div>
      </div>

      {!currentShift && shiftMissing ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Open a shift</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2 sm:w-64">
              <Label>Register</Label>
              <Select value={selectedRegisterId} onValueChange={setRegisterId}>
                <SelectTrigger aria-label="Register">
                  <SelectValue placeholder="Select register" />
                </SelectTrigger>
                <SelectContent>
                  {registers.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:w-40">
              <Label htmlFor="opening-cash">Opening cash</Label>
              <Input
                id="opening-cash"
                type="number"
                step="0.01"
                min="0"
                value={openingCash}
                onChange={(event) => setOpeningCash(event.target.value)}
              />
            </div>
            <Button
              onClick={() => openShift.mutate()}
              disabled={
                openShift.isPending || !selectedRegisterId || registers.options.length === 0
              }
            >
              {openShift.isPending ? <Loader2 className="animate-spin" /> : null}
              Open shift
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {shiftQuery.isError && !shiftMissing ? (
        <ErrorState
          title="Could not load shift"
          message={getApiErrorMessage(shiftQuery.error)}
          onRetry={() => void shiftQuery.refetch()}
        />
      ) : null}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="min-w-0 space-y-4">
          <Card className="min-w-0 gap-0 overflow-hidden py-0">
            <div className="flex min-w-0 flex-col gap-3 p-3">
              <div className="relative">
                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      handleScannerEnter();
                    }
                  }}
                  placeholder="Scan barcode or search products…"
                  className="h-12 pl-10 text-base"
                  aria-label="Scan barcode or search products"
                  autoFocus
                />
              </div>
              <div className="flex max-w-full min-w-0 gap-2 overflow-x-auto pb-1">
                <Button
                  variant={categoryId ? 'outline' : 'default'}
                  size="sm"
                  className="shrink-0"
                  onClick={() => setCategoryId('')}
                >
                  All
                </Button>
                {categories.map((category) => (
                  <Button
                    key={category.id}
                    variant={categoryId === category.id ? 'default' : 'outline'}
                    size="sm"
                    className="shrink-0"
                    onClick={() => setCategoryId(category.id)}
                  >
                    {category.name}
                  </Button>
                ))}
              </div>
            </div>
          </Card>

          {productsQuery.isPending ? (
            <div className="flex justify-center py-20">
              <Spinner className="size-7" />
            </div>
          ) : productsQuery.isError ? (
            <ErrorState
              title="Could not load products"
              message={getApiErrorMessage(productsQuery.error)}
              onRetry={() => void productsQuery.refetch()}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No products found"
              description="Try another search or category."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addProduct(product)}
                  className="bg-card hover:border-primary/50 hover:bg-accent/40 flex min-h-32 flex-col justify-between rounded-xl border p-3 text-left transition-colors"
                >
                  <div>
                    <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
                    <p className="text-muted-foreground mt-0.5 font-mono text-[10px]">
                      {product.sku}
                    </p>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <span className="text-base font-semibold">
                      {formatAmount(product.sellingPrice)}
                    </span>
                    {product.category ? (
                      <span className="text-muted-foreground max-w-24 truncate text-[10px]">
                        {product.category.name}
                      </span>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden xl:block">{renderCart('desktop')}</div>
      </div>

      {cart.length > 0 ? (
        <div className="bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur-sm xl:hidden">
          <div className="mx-auto flex w-full max-w-7xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs">
                {cartQuantity} {cartQuantity === 1 ? 'item' : 'items'}
              </p>
              <p className="truncate text-base font-semibold">{formatAmount(totals.total)}</p>
            </div>
            <Button variant="outline" className="h-11" onClick={() => setCartOpen(true)}>
              <ShoppingCart />
              View cart
            </Button>
            <Button className="h-11" onClick={handleCharge} disabled={!currentShift}>
              Charge
            </Button>
          </div>
        </div>
      ) : null}

      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[90svh] gap-0 overflow-y-auto p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Shopping cart</SheetTitle>
            <SheetDescription>Review the cart and take payment.</SheetDescription>
          </SheetHeader>
          {renderCart('sheet')}
        </SheetContent>
      </Sheet>

      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Take payment</DialogTitle>
            <DialogDescription>
              Total due {formatAmount(totals.total)}. Split payments are supported.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {payments.map((payment, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
                  <Select
                    value={payment.method}
                    onValueChange={(value) =>
                      setPayments((current) =>
                        current.map((line, lineIndex) =>
                          lineIndex === index
                            ? {
                                ...line,
                                method: value as PaymentLine['method'],
                                confirmed: false,
                                referenceNumber: '',
                              }
                            : line,
                        ),
                      )
                    }
                  >
                    <SelectTrigger aria-label={`Payment method ${index + 1}`}>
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
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={payment.amount}
                    onChange={(event) =>
                      setPayments((current) =>
                        current.map((line, lineIndex) =>
                          lineIndex === index ? { ...line, amount: event.target.value } : line,
                        ),
                      )
                    }
                    aria-label={`Payment ${index + 1} amount`}
                  />
                  {payments.length > 1 ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove payment ${index + 1}`}
                      onClick={() =>
                        setPayments((current) =>
                          current.filter((_, lineIndex) => lineIndex !== index),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  ) : null}
                </div>
                {['BANK_TRANSFER', 'QR_PAYMENT'].includes(payment.method) ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      value={payment.referenceNumber}
                      onChange={(event) =>
                        setPayments((current) =>
                          current.map((line, lineIndex) =>
                            lineIndex === index
                              ? { ...line, referenceNumber: event.target.value }
                              : line,
                          ),
                        )
                      }
                      placeholder="Confirmation / reference number"
                      aria-label={`Payment ${index + 1} reference`}
                    />
                    <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                      <Checkbox
                        checked={payment.confirmed}
                        onCheckedChange={(checked) =>
                          setPayments((current) =>
                            current.map((line, lineIndex) =>
                              lineIndex === index ? { ...line, confirmed: checked === true } : line,
                            ),
                          )
                        }
                      />
                      Confirmed
                    </label>
                  </div>
                ) : null}
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPayments((current) => [
                  ...current,
                  { method: 'CARD', amount: '', referenceNumber: '', confirmed: false },
                ])
              }
            >
              <Plus />
              Split payment
            </Button>

            <div className="bg-muted/50 space-y-2 rounded-lg p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Due</span>
                <span>{formatAmount(totals.total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tendered</span>
                <span>{formatAmount(paymentTotal)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-muted-foreground">Change</span>
                <span>{formatAmount(change)}</span>
              </div>
              {paymentTotal < totals.total ? (
                <p className="text-destructive text-xs">
                  Remaining {formatAmount(totals.total - paymentTotal)}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setPaymentOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createSale.mutate()}
                disabled={
                  createSale.isPending ||
                  paymentTotal < totals.total ||
                  payments.some((payment) => Number(payment.amount || 0) <= 0)
                }
              >
                {createSale.isPending ? <Loader2 className="animate-spin" /> : null}
                Complete sale
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <ReceiptDialog
        saleId={receiptSaleId}
        open={receiptSaleId !== null}
        onOpenChange={(open) => {
          if (!open) setReceiptSaleId(null);
        }}
      />
    </div>
  );
}
