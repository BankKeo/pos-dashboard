import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type CategoryRow = Required<Schema<'Category'>> & {
  parent?: { id: string; name: string; code: string } | null;
  _count?: { children: number; products: number };
};

const schema = z.object({
  name: requiredText(150, 'Category name'),
  code: codeField,
  description: optionalText(2000, 'Description'),
  parentId: z.string(),
  image: optionalText(500, 'Image URL'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<CategoryRow>('/categories');

export function CategoriesPage() {
  const optionsQuery = useQuery({
    queryKey: ['categories', 'options'],
    queryFn: ({ signal }) =>
      api.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
  });

  const parentOptions = useMemo(
    () =>
      (optionsQuery.data?.data ?? []).map((category) => ({
        label: category.name,
        value: category.id,
      })),
    [optionsQuery.data],
  );

  const config = useMemo<ResourcePageConfig<CategoryRow, FormValues>>(
    () => ({
      key: 'categories',
      entityName: 'Category',
      title: 'Categories',
      description: 'Organize products into a hierarchy of categories.',
      viewPermission: 'categories.view',
      createPermission: 'categories.create',
      updatePermission: 'categories.update',
      deletePermission: 'categories.delete',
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
        { key: 'parentId', label: 'parent', allLabel: 'All parents', options: parentOptions },
      ],
      columns: [
        {
          header: 'Category',
          render: (item) => (
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-muted-foreground font-mono text-xs">{item.code}</p>
            </div>
          ),
        },
        { header: 'Parent', render: (item) => item.parent?.name ?? 'Root' },
        {
          header: 'Products',
          render: (item) => item._count?.products ?? 0,
        },
        { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
        { header: 'Created', render: (item) => formatDate(item.createdAt) },
      ],
      detailFields: [
        { label: 'Name', render: (item) => item.name },
        { label: 'Code', render: (item) => item.code },
        { label: 'Parent', render: (item) => item.parent?.name ?? 'Root category' },
        { label: 'Products', render: (item) => item._count?.products ?? 0 },
        { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
        { label: 'Description', render: (item) => item.description || '—' },
        { label: 'Image', render: (item) => item.image || '—' },
      ],
      form: {
        schema,
        fields: [
          { name: 'name', label: 'Name', kind: 'text', placeholder: 'Coffee' },
          { name: 'code', label: 'Code', kind: 'text', placeholder: 'COFFEE' },
          {
            name: 'parentId',
            label: 'Parent category',
            kind: 'select',
            emptyLabel: 'Root category',
            options: parentOptions,
          },
          { name: 'image', label: 'Image URL', kind: 'text' },
          { name: 'isActive', label: 'Active', kind: 'switch' },
          { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
        ],
        defaultValues: (item) => ({
          name: item?.name ?? '',
          code: item?.code ?? '',
          description: item?.description ?? '',
          parentId: item?.parentId ?? '',
          image: item?.image ?? '',
          isActive: item?.isActive ?? true,
        }),
        toInput: (values) => ({
          name: values.name,
          code: values.code,
          description: values.description || undefined,
          parentId: values.parentId || null,
          image: values.image || undefined,
          isActive: values.isActive,
        }),
      },
    }),
    [parentOptions],
  );

  return <ResourcePage config={config} />;
}
