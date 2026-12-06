import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Unit = Required<Schema<'Unit'>>;

const schema = z.object({
  name: requiredText(100, 'Unit name'),
  abbreviation: z.string().trim().min(1, 'Abbreviation is required').max(20),
  code: codeField,
  description: optionalText(2000, 'Description'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<Unit>('/units');

const config: ResourcePageConfig<Unit, FormValues> = {
  key: 'units',
  entityName: 'Unit',
  title: 'Units',
  description: 'Manage measurement units used by products.',
  viewPermission: 'units.view',
  createPermission: 'units.create',
  updatePermission: 'units.update',
  deletePermission: 'units.delete',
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
    { header: 'Unit', render: (item) => item.name },
    { header: 'Abbreviation', render: (item) => item.abbreviation },
    { header: 'Code', render: (item) => <span className="font-mono text-xs">{item.code}</span> },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Abbreviation', render: (item) => item.abbreviation },
    { label: 'Code', render: (item) => item.code },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Kilogram' },
      { name: 'abbreviation', label: 'Abbreviation', kind: 'text', placeholder: 'kg' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'KG' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      abbreviation: item?.abbreviation ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      abbreviation: values.abbreviation,
      code: values.code,
      description: values.description || undefined,
      isActive: values.isActive,
    }),
  },
};

export function UnitsPage() {
  return <ResourcePage config={config} />;
}
