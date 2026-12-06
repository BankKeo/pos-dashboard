import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import {
  codeField,
  optionalEmailField,
  optionalPhoneField,
  optionalText,
  requiredText,
} from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Customer = Required<Schema<'Customer'>>;

const schema = z.object({
  code: codeField,
  name: requiredText(150, 'Customer name'),
  phone: optionalPhoneField,
  email: optionalEmailField(),
  address: optionalText(500, 'Address'),
  city: optionalText(100, 'City'),
  country: optionalText(100, 'Country'),
  taxNumber: optionalText(50, 'Tax number'),
  notes: optionalText(2000, 'Notes'),
  isWalkIn: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Customer>('/customers');

const config: ResourcePageConfig<Customer, FormValues> = {
  key: 'customers',
  entityName: 'Customer',
  title: 'Customers',
  description: 'Manage customer accounts used for sales and receipts.',
  viewPermission: 'customers.view',
  createPermission: 'customers.create',
  updatePermission: 'customers.update',
  deletePermission: 'customers.delete',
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
      key: 'isWalkIn',
      label: 'customer type',
      allLabel: 'All customers',
      options: [
        { label: 'Walk-in', value: 'true' },
        { label: 'Registered', value: 'false' },
      ],
    },
  ],
  columns: [
    {
      header: 'Customer',
      render: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-muted-foreground text-xs">{item.code}</p>
        </div>
      ),
    },
    { header: 'Phone', render: (item) => item.phone || '—' },
    { header: 'Email', render: (item) => item.email || '—' },
    { header: 'City', render: (item) => item.city || '—' },
    {
      header: 'Type',
      render: (item) => (item.isWalkIn ? 'Walk-in' : 'Registered'),
    },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Phone', render: (item) => item.phone || '—' },
    { label: 'Email', render: (item) => item.email || '—' },
    { label: 'City', render: (item) => item.city || '—' },
    { label: 'Country', render: (item) => item.country || '—' },
    { label: 'Type', render: (item) => (item.isWalkIn ? 'Walk-in' : 'Registered') },
    { label: 'Tax number', render: (item) => item.taxNumber || '—' },
    { label: 'Address', render: (item) => item.address || '—' },
    { label: 'Notes', render: (item) => item.notes || '—' },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Walk-in Customer' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'CUST_WALKIN' },
      { name: 'phone', label: 'Phone', kind: 'tel' },
      { name: 'email', label: 'Email', kind: 'email' },
      { name: 'city', label: 'City', kind: 'text' },
      { name: 'country', label: 'Country', kind: 'text' },
      { name: 'taxNumber', label: 'Tax number', kind: 'text' },
      { name: 'address', label: 'Address', kind: 'text' },
      { name: 'notes', label: 'Notes', kind: 'textarea', span: 2 },
      { name: 'isWalkIn', label: 'Walk-in customer', kind: 'switch' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
    ],
    defaultValues: (item) => ({
      code: item?.code ?? '',
      name: item?.name ?? '',
      phone: item?.phone ?? '',
      email: item?.email ?? '',
      address: item?.address ?? '',
      city: item?.city ?? '',
      country: item?.country ?? '',
      taxNumber: item?.taxNumber ?? '',
      notes: item?.notes ?? '',
      isWalkIn: item?.isWalkIn ?? false,
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      code: values.code,
      name: values.name,
      phone: values.phone || null,
      email: values.email || null,
      address: values.address || undefined,
      city: values.city || undefined,
      country: values.country || undefined,
      taxNumber: values.taxNumber || undefined,
      notes: values.notes || undefined,
      isWalkIn: values.isWalkIn,
      isActive: values.isActive,
    }),
  },
};

export function CustomersPage() {
  return <ResourcePage config={config} />;
}
