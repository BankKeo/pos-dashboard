import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type ExpenseCategory = Required<Schema<'ExpenseCategory'>>;

const schema = z.object({
  name: requiredText(150, 'Category name'),
  code: codeField,
  description: optionalText(2000, 'Description'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<ExpenseCategory>('/expense-categories');

const config: ResourcePageConfig<ExpenseCategory, FormValues> = {
  key: 'expense-categories',
  entityName: 'Expense category',
  title: 'Expense categories',
  description: 'Organize operating expenses into reporting categories.',
  viewPermission: 'expenses.view',
  createPermission: 'expenses.create',
  updatePermission: 'expenses.update',
  deletePermission: 'expenses.delete',
  list: api.list,
  getId: (item) => item.id,
  getLabel: (item) => item.name,
  isActive: (item) => item.isActive,
  create: api.create,
  update: api.update,
  remove: api.remove,
  filters: [ACTIVE_FILTER],
  columns: [
    { header: 'Category', render: (item) => item.name },
    { header: 'Code', render: (item) => <span className="font-mono text-xs">{item.code}</span> },
    {
      header: 'Description',
      render: (item) => (
        <span className="text-muted-foreground line-clamp-1 max-w-xs">
          {item.description || '—'}
        </span>
      ),
    },
    { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { header: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  detailFields: [
    { label: 'Name', render: (item) => item.name },
    { label: 'Code', render: (item) => item.code },
    { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
    { label: 'Description', render: (item) => item.description || '—' },
    { label: 'Created', render: (item) => formatDate(item.createdAt) },
  ],
  form: {
    schema,
    fields: [
      { name: 'name', label: 'Name', kind: 'text', placeholder: 'Utilities' },
      { name: 'code', label: 'Code', kind: 'text', placeholder: 'UTILITIES' },
      { name: 'isActive', label: 'Active', kind: 'switch' },
      { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
    ],
    defaultValues: (item) => ({
      name: item?.name ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      isActive: item?.isActive ?? true,
    }),
    toInput: (values) => ({
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      isActive: values.isActive,
    }),
  },
};

export function ExpenseCategoriesPage() {
  return <ResourcePage config={config} />;
}
