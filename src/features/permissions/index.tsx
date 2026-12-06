import { z } from 'zod';

import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { optionalText, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Permission = Required<Schema<'Permission'>>;

const schema = z.object({
  name: requiredText(120, 'Permission name'),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Code must be at least 3 characters')
    .max(100)
    .regex(/^[a-z0-9]+(\.[a-z0-9_]+)+$/, 'Code must look like module.action'),
  module: z
    .string()
    .trim()
    .min(1, 'Module is required')
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/, 'Module may only contain letters, numbers, dashes and underscores'),
  description: optionalText(500, 'Description'),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Permission>('/permissions');

const config: ResourcePageConfig<Permission, FormValues> = {
  key: 'permissions',
  entityName: 'Permission',
  title: 'Permissions',
  description: 'Manage granular permissions assigned to roles.',
  viewPermission: 'permissions.view',
  createPermission: 'permissions.manage',
  updatePermission: 'permissions.manage',
  deletePermission: 'permissions.manage',
  list: api.list,
  getId: (item) => item.id,
  getLabel: (item) => item.name,
  create: api.create,
  update: api.update,
  remove: api.remove,
  columns: [
    { header: 'Permission', render: (item) => item.name },
    {
      header: 'Code',
      render: (item) => <span className="font-mono text-xs">{item.code}</span>,
    },
    {
      header: 'Module',
      render: (item) => <span className="font-mono text-xs">{item.module}</span>,
    },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Module', render: (item) => item.module },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'View products' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'products.view' },
      { name: 'module', label: 'Module', kind: 'text', placeholder: 'PRODUCTS' },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      module: item?.module ?? '',
      description: item?.description ?? '',
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      module: values.module.toUpperCase(),
      description: values.description || undefined,
    }),
  },
};

export function PermissionsPage() {
  return <ResourcePage config={config} />;
}
