import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, optionalUrlField } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Brand = Required<Schema<'Brand'>>;

const schema = z.object({
  name: z.string().trim().min(1, 'Brand name is required').max(150),
  code: codeField,
  description: optionalText(2000, 'Description'),
  image: optionalUrlField,
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Brand>('/brands');

const config: ResourcePageConfig<Brand, FormValues> = {
  key: 'brands',
  entityName: 'Brand',
  title: 'Brands',
  description: 'Manage the product brands available in your catalog.',
  viewPermission: 'brands.view',
  createPermission: 'brands.create',
  updatePermission: 'brands.update',
  deletePermission: 'brands.delete',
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
      header: 'Brand',
      render: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-muted-foreground max-w-xs truncate text-xs">
            {item.description || 'No description'}
          </p>
        </div>
      ),
    },
    { header: 'Code', render: (item) => <span className="font-mono text-xs">{item.code}</span> },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { label: 'Image', render: (item) => item.image || '—' },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'House Blend' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'HOUSE_BLEND' },
      { name: 'image', label: 'Image URL', kind: 'text', placeholder: 'https://…' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      image: item?.image ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      image: values.image || undefined,
      isActive: values.isActive,
    }),
  },
};

export function BrandsPage() {
  return <ResourcePage config={config} />;
}
