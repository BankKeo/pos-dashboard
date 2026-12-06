import type { Schema } from '@/types/api-schema';

export type SaleItem = Required<Schema<'SaleItem'>>;
export type SalePayment = Required<Schema<'Payment'>>;

export interface SaleUserRef {
  id: string;
  name: string;
  username: string;
}

export type SaleDetail = Omit<Required<Schema<'Sale'>>, 'items' | 'payments'> & {
  items: SaleItem[];
  payments: SalePayment[];
  cashier?: SaleUserRef | null;
  customer?: { id: string; name: string; code: string; phone?: string | null } | null;
  store?: { id: string; name: string; code: string } | null;
  register?: { id: string; name: string; code: string } | null;
  warehouse?: { id: string; name: string; code: string } | null;
  refunds?: Array<{ id: string; refundNumber: string; status: string; refundAmount: string }>;
};
