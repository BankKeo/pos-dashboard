import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import {
  ResourcePage,
  type ResourceOption,
  type ResourcePageConfig,
} from '@/components/shared/resource-page';
import { optionalText, requiredMoneyField, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDate } from '@/lib/utils';
import { useStores } from '@/features/users/hooks/use-users';
import type { Schema } from '@/types/api-schema';

type ExpenseRow = Required<Schema<'Expense'>>;

const PAYMENT_METHODS: ResourceOption[] = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Card', value: 'CARD' },
  { label: 'Bank transfer', value: 'BANK_TRANSFER' },
  { label: 'QR payment', value: 'QR_PAYMENT' },
  { label: 'Other', value: 'OTHER' },
];

const schema = z.object({
  storeId: z.string().min(1, 'Store is required'),
  categoryId: z.string().min(1, 'Category is required'),
  paymentMethod: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'QR_PAYMENT', 'OTHER']),
  expenseDate: z.string().min(1, 'Expense date is required'),
  description: requiredText(1000, 'Description'),
  referenceNumber: optionalText(100, 'Reference number'),
  amount: requiredMoneyField('Amount'),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<ExpenseRow>('/expenses');
const categoriesApi = createResourceApi<Required<Schema<'ExpenseCategory'>>>('/expense-categories');

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ExpensesPage() {
  const storesQuery = useStores();
  const categoriesQuery = useQuery({
    queryKey: ['expense-category-options'],
    queryFn: ({ signal }) =>
      categoriesApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
  });

  const storeOptions = useMemo(
    () =>
      (storesQuery.data ?? []).map((store) => ({
        label: store.name,
        value: store.id,
      })),
    [storesQuery.data],
  );
  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data?.data ?? []).map((category) => ({
        label: category.name,
        value: category.id,
      })),
    [categoriesQuery.data],
  );

  const config = useMemo<ResourcePageConfig<ExpenseRow, FormValues>>(
    () => ({
      key: 'expenses',
      entityName: 'Expense',
      title: 'Expenses',
      description: 'Record operating expenses and review spending by category.',
      viewPermission: 'expenses.view',
      createPermission: 'expenses.create',
      updatePermission: 'expenses.update',
      deletePermission: 'expenses.delete',
      list: api.list,
      getId: (item) => item.id,
      getLabel: (item) => item.description,
      create: api.create,
      update: api.update,
      remove: api.remove,
      filters: [
        { key: 'storeId', label: 'store', allLabel: 'All stores', options: storeOptions },
        {
          key: 'categoryId',
          label: 'category',
          allLabel: 'All categories',
          options: categoryOptions,
        },
        {
          key: 'paymentMethod',
          label: 'payment method',
          allLabel: 'All methods',
          options: PAYMENT_METHODS,
        },
        { key: 'from', label: 'From', kind: 'date' },
        { key: 'to', label: 'To', kind: 'date' },
      ],
      columns: [
        {
          header: 'Expense',
          render: (item) => (
            <div>
              <p className="font-medium">{item.description}</p>
              <p className="text-muted-foreground font-mono text-xs">{item.expenseNumber}</p>
            </div>
          ),
        },
        { header: 'Date', render: (item) => formatDate(item.expenseDate) },
        { header: 'Category', render: (item) => item.category?.name ?? '—' },
        { header: 'Store', render: (item) => item.store?.name ?? '—' },
        { header: 'Method', render: (item) => item.paymentMethod },
        { header: 'Amount', render: (item) => formatAmount(item.amount) },
      ],
      detailFields: [
        { label: 'Expense number', render: (item) => item.expenseNumber },
        { label: 'Description', render: (item) => item.description },
        { label: 'Date', render: (item) => formatDate(item.expenseDate) },
        { label: 'Category', render: (item) => item.category?.name ?? '—' },
        { label: 'Store', render: (item) => item.store?.name ?? '—' },
        { label: 'Payment method', render: (item) => item.paymentMethod },
        { label: 'Amount', render: (item) => formatAmount(item.amount) },
        { label: 'Reference', render: (item) => item.referenceNumber || '—' },
      ],
      form: {
        schema,
        fields: [
          {
            name: 'storeId',
            label: 'Store',
            kind: 'select',
            options: storeOptions,
            placeholder: 'Select store',
          },
          {
            name: 'categoryId',
            label: 'Category',
            kind: 'select',
            options: categoryOptions,
            placeholder: 'Select category',
          },
          {
            name: 'paymentMethod',
            label: 'Payment method',
            kind: 'select',
            options: PAYMENT_METHODS,
          },
          { name: 'expenseDate', label: 'Expense date', kind: 'date' },
          { name: 'amount', label: 'Amount', kind: 'number', step: '0.01' },
          { name: 'referenceNumber', label: 'Reference number', kind: 'text' },
          { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
        ],
        defaultValues: (item) => ({
          storeId: item?.storeId ?? '',
          categoryId: item?.categoryId ?? '',
          paymentMethod: item?.paymentMethod ?? 'CASH',
          expenseDate: item?.expenseDate?.slice(0, 10) ?? today(),
          description: item?.description ?? '',
          referenceNumber: item?.referenceNumber ?? '',
          amount: item?.amount ?? '',
        }),
        toInput: (values) => ({
          storeId: values.storeId,
          categoryId: values.categoryId,
          paymentMethod: values.paymentMethod,
          expenseDate: values.expenseDate,
          description: values.description,
          referenceNumber: values.referenceNumber || undefined,
          amount: values.amount,
        }),
      },
    }),
    [categoryOptions, storeOptions],
  );

  return <ResourcePage config={config} />;
}
