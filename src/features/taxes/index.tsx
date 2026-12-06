import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, requiredRateField } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Tax = Required<Schema<'Tax'>>;

const schema = z.object({
  name: z.string().trim().min(1, 'Tax name is required').max(150),
  code: codeField,
  rate: requiredRateField('Rate'),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  description: optionalText(2000, 'Description'),
  isInclusive: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Tax>('/taxes');

const config: ResourcePageConfig<Tax, FormValues> = {
  key: 'taxes',
  entityName: 'Tax',
  title: 'Taxes',
  description: 'Configure tax rates applied to products and sales.',
  viewPermission: 'taxes.view',
  createPermission: 'taxes.create',
  updatePermission: 'taxes.update',
  deletePermission: 'taxes.delete',
  list: api.list,
  getId: (item) => item.id,
  getLabel: (item) => item.name,
  isActive: (item) => item.isActive,
  create: api.create,
  update: api.update,
  remove: api.remove,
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
    { header: 'Tax', render: (item) => item.name },
    { header: 'Code', render: (item) => <span className="font-mono text-xs">{item.code}</span> },
    {
      header: 'Rate',
      render: (item) => (item.type === 'PERCENTAGE' ? `${item.rate}%` : item.rate),
    },
    { header: 'Type', render: (item) => item.type },
    {
      header: 'Inclusive',
      render: (item) => (item.isInclusive ? 'Inclusive' : 'Exclusive'),
    },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Rate', render: (item) => item.rate },
    { label: 'Type', render: (item) => item.type },
    { label: 'Inclusive', render: (item) => (item.isInclusive ? 'Yes' : 'No') },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'VAT 10%' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'VAT_10' },
      {
        name: 'type',
        label: 'Type',
        kind: 'select',
        options: [
          { label: 'Percentage', value: 'PERCENTAGE' },
          { label: 'Fixed', value: 'FIXED' },
        ],
      },
      { name: 'rate', label: 'Rate', kind: 'number', step: '0.0001', placeholder: '10' },
      { name: 'isInclusive', label: 'Tax inclusive', kind: 'switch' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      rate: item?.rate ?? '',
      type: item?.type ?? 'PERCENTAGE',
      description: item?.description ?? '',
      isInclusive: item?.isInclusive ?? false,
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      rate: values.rate,
      type: values.type,
      description: values.description || undefined,
      isInclusive: values.isInclusive,
      isActive: values.isActive,
    }),
  },
};

export function TaxesPage() {
  return <ResourcePage config={config} />;
}
