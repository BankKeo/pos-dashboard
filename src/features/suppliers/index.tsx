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

type Supplier = Required<Schema<'Supplier'>>;

const schema = z.object({
  code: codeField,
  name: requiredText(150, 'Supplier name'),
  contactPerson: optionalText(150, 'Contact person'),
  phone: optionalPhoneField,
  email: optionalEmailField(),
  address: optionalText(500, 'Address'),
  city: optionalText(100, 'City'),
  country: optionalText(100, 'Country'),
  taxNumber: optionalText(50, 'Tax number'),
  notes: optionalText(2000, 'Notes'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Supplier>('/suppliers');

const config: ResourcePageConfig<Supplier, FormValues> = {
  key: 'suppliers',
  entityName: 'Supplier',
  title: 'Suppliers',
  description: 'Manage vendors used for purchase orders and goods receiving.',
  viewPermission: 'suppliers.view',
  createPermission: 'suppliers.create',
  updatePermission: 'suppliers.update',
  deletePermission: 'suppliers.delete',
  list: api.list,
  getId: (item) => item.id,
  getLabel: (item) => item.name,
  isActive: (item) => item.isActive,
  create: api.create,
  update: api.update,
  remove: api.remove,
  setActive: api.setActive,
  filters: [ACTIVE_FILTER],
  columns: [
    {
      header: 'Supplier',
      render: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-muted-foreground text-xs">{item.code}</p>
        </div>
      ),
    },
    { header: 'Contact', render: (item) => item.contactPerson || '—' },
    { header: 'Phone', render: (item) => item.phone || '—' },
    { header: 'City', render: (item) => item.city || '—' },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Contact', render: (item) => item.contactPerson || '—' },
    { label: 'Phone', render: (item) => item.phone || '—' },
    { label: 'Email', render: (item) => item.email || '—' },
    { label: 'City', render: (item) => item.city || '—' },
    { label: 'Country', render: (item) => item.country || '—' },
    { label: 'Tax number', render: (item) => item.taxNumber || '—' },
    { label: 'Address', render: (item) => item.address || '—' },
    { label: 'Notes', render: (item) => item.notes || '—' },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Highland Coffee Co.' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'SUP_HIGHLAND' },
      { name: 'contactPerson', label: 'Contact person', kind: 'text' },
      { name: 'phone', label: 'Phone', kind: 'tel' },
      { name: 'email', label: 'Email', kind: 'email' },
      { name: 'taxNumber', label: 'Tax number', kind: 'text' },
      { name: 'city', label: 'City', kind: 'text' },
      { name: 'country', label: 'Country', kind: 'text' },
      { name: 'address', label: 'Address', kind: 'text', span: 2 },
      { name: 'notes', label: 'Notes', kind: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active', kind: 'switch' },
    ],
    defaultValues: (item) => ({
      code: item?.code ?? '',
      name: item?.name ?? '',
      contactPerson: item?.contactPerson ?? '',
      phone: item?.phone ?? '',
      email: item?.email ?? '',
      address: item?.address ?? '',
      city: item?.city ?? '',
      country: item?.country ?? '',
      taxNumber: item?.taxNumber ?? '',
      notes: item?.notes ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      code: values.code,
      name: values.name,
      contactPerson: values.contactPerson || undefined,
      phone: values.phone || null,
      email: values.email || null,
      address: values.address || undefined,
      city: values.city || undefined,
      country: values.country || undefined,
      taxNumber: values.taxNumber || undefined,
      notes: values.notes || undefined,
      isActive: values.isActive,
    }),
  },
};

export function SuppliersPage() {
  return <ResourcePage config={config} />;
}
