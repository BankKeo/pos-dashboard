import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { optionalDateField, optionalMoneyField, requiredRateField } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Discount = Required<Schema<'Discount'>>;

const schema = z.object({
  name: z.string().trim().min(1, 'Discount name is required').max(150),
  code: z
    .string()
    .trim()
    .min(1, 'Discount code is required')
    .max(50)
    .regex(/^[A-Za-z0-9._-]+$/, 'Invalid discount code'),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: requiredRateField('Value'),
  startDate: optionalDateField,
  endDate: optionalDateField,
  minPurchaseAmount: optionalMoneyField('Minimum purchase'),
  maxDiscountAmount: optionalMoneyField('Maximum discount'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Discount>('/discounts');

function dateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

const config: ResourcePageConfig<Discount, FormValues> = {
  key: 'discounts',
  entityName: 'Discount',
  title: 'Discounts',
  description: 'Create percentage or fixed-amount discounts for the POS.',
  viewPermission: 'discounts.view',
  createPermission: 'discounts.create',
  updatePermission: 'discounts.update',
  list: api.list,
  getId: (item) => item.id,
  getLabel: (item) => item.name,
  isActive: (item) => item.isActive,
  create: api.create,
  update: api.update,
  setActive: api.setActive,
  filters: [
    ACTIVE_FILTER,
    {
      key: 'type',
      label: 'type',
      allLabel: 'All types',
      options: [
        { label: 'Percentage', value: 'PERCENTAGE' },
        { label: 'Fixed', value: 'FIXED' },
      ],
    },
  ],
  columns: [
    {
      header: 'Discount',
      render: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-muted-foreground font-mono text-xs">{item.code}</p>
        </div>
      ),
    },
    {
      header: 'Value',
      render: (item) => (item.type === 'PERCENTAGE' ? `${item.value}%` : item.value),
    },
    {
      header: 'Window',
      render: (item) => (
        <span className="text-xs">
          {item.startDate ? formatDate(item.startDate) : 'Always'} —{' '}
          {item.endDate ? formatDate(item.endDate) : 'No end'}
        </span>
      ),
    },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Type', render: (item) => item.type },
    { label: 'Value', render: (item) => item.value },
    { label: 'Starts', render: (item) => (item.startDate ? formatDate(item.startDate) : 'Always') },
    { label: 'Ends', render: (item) => (item.endDate ? formatDate(item.endDate) : 'No end') },
    { label: 'Minimum purchase', render: (item) => item.minPurchaseAmount },
    { label: 'Maximum discount', render: (item) => item.maxDiscountAmount ?? '—' },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Happy hour' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'HAPPY10' },
      {
        name: 'type',
        label: 'Type',
        kind: 'select',
        options: [
          { label: 'Percentage', value: 'PERCENTAGE' },
          { label: 'Fixed amount', value: 'FIXED' },
        ],
      },
      { name: 'value', label: 'Value', kind: 'number', step: '0.0001' },
      { name: 'startDate', label: 'Start date', kind: 'date' },
      { name: 'endDate', label: 'End date', kind: 'date' },
      { name: 'minPurchaseAmount', label: 'Minimum purchase', kind: 'number', step: '0.01' },
      { name: 'maxDiscountAmount', label: 'Maximum discount', kind: 'number', step: '0.01' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      type: item?.type ?? 'PERCENTAGE',
      value: item?.value ?? '',
      startDate: dateInput(item?.startDate),
      endDate: dateInput(item?.endDate),
      minPurchaseAmount: item?.minPurchaseAmount ?? '',
      maxDiscountAmount: item?.maxDiscountAmount ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      type: values.type,
      value: values.value,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
      minPurchaseAmount: values.minPurchaseAmount || undefined,
      maxDiscountAmount: values.maxDiscountAmount || null,
      isActive: values.isActive,
    }),
  },
};

export function DiscountsPage() {
  return <ResourcePage config={config} />;
}
