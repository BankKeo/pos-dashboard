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

type Store = Required<Schema<'Store'>>;

const schema = z.object({
  name: requiredText(150, 'Store name'),
  code: codeField,
  description: optionalText(2000, 'Description'),
  phone: optionalPhoneField,
  email: optionalEmailField(),
  address: optionalText(500, 'Address'),
  city: optionalText(100, 'City'),
  country: optionalText(100, 'Country'),
  logo: optionalText(500, 'Logo URL'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Store>('/stores');

const config: ResourcePageConfig<Store, FormValues> = {
  key: 'stores',
  entityName: 'Store',
  title: 'Stores',
  description: 'Manage store locations, contact details and availability.',
  viewPermission: 'stores.view',
  createPermission: 'stores.manage',
  updatePermission: 'stores.manage',
  deletePermission: 'stores.manage',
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
      header: 'Store',
      render: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-muted-foreground font-mono text-xs">{item.code}</p>
        </div>
      ),
    },
    { header: 'City', render: (item) => item.city || '—' },
    { header: 'Phone', render: (item) => item.phone || '—' },
    { header: 'Email', render: (item) => item.email || '—' },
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
    { label: 'Address', render: (item) => item.address || '—' },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Main Store' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'MAIN' },
      { name: 'phone', label: 'Phone', kind: 'tel' },
      { name: 'email', label: 'Email', kind: 'email' },
      { name: 'city', label: 'City', kind: 'text' },
      { name: 'country', label: 'Country', kind: 'text' },
      { name: 'address', label: 'Address', kind: 'text', span: 2 },
      { name: 'logo', label: 'Logo URL', kind: 'text', span: 2 },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active', kind: 'switch' },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      phone: item?.phone ?? '',
      email: item?.email ?? '',
      address: item?.address ?? '',
      city: item?.city ?? '',
      country: item?.country ?? '',
      logo: item?.logo ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      phone: values.phone || undefined,
      email: values.email || null,
      address: values.address || undefined,
      city: values.city || undefined,
      country: values.country || undefined,
      logo: values.logo || undefined,
      isActive: values.isActive,
    }),
  },
};

export function StoresPage() {
  return <ResourcePage config={config} />;
}
