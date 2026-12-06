import { useMemo } from 'react';

import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { codeField, optionalText, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatDate } from '@/lib/utils';
import { useStores } from '@/features/users/hooks/use-users';
import type { Schema } from '@/types/api-schema';

type WarehouseRow = Required<Schema<'Warehouse'>>;

const schema = z.object({
  storeId: z.string().min(1, 'Store is required'),
  name: requiredText(150, 'Warehouse name'),
  code: codeField,
  description: optionalText(2000, 'Description'),
  address: optionalText(500, 'Address'),
  isDefault: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<WarehouseRow>('/warehouses');

export function WarehousesPage() {
  const storesQuery = useStores();
  const storeOptions = useMemo(
    () =>
      (storesQuery.data ?? []).map((store) => ({
        label: `${store.name} (${store.code})`,
        value: store.id,
      })),
    [storesQuery.data],
  );

  const config = useMemo<ResourcePageConfig<WarehouseRow, FormValues>>(
    () => ({
      key: 'warehouses',
      entityName: 'Warehouse',
      title: 'Warehouses',
      description: 'Manage stock locations for each store.',
      viewPermission: 'warehouses.view',
      createPermission: 'warehouses.create',
      updatePermission: 'warehouses.update',
      deletePermission: 'warehouses.delete',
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
        { key: 'storeId', label: 'store', allLabel: 'All stores', options: storeOptions },
      ],
      columns: [
        {
          header: 'Warehouse',
          render: (item) => (
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-muted-foreground font-mono text-xs">{item.code}</p>
            </div>
          ),
        },
        { header: 'Store', render: (item) => item.store.name },
        { header: 'Default', render: (item) => (item.isDefault ? 'Yes' : 'No') },
        { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
        { header: 'Created', render: (item) => formatDate(item.createdAt) },
      ],
      detailFields: [
        { label: 'Name', render: (item) => item.name },
        { label: 'Code', render: (item) => item.code },
        { label: 'Store', render: (item) => item.store.name },
        { label: 'Default', render: (item) => (item.isDefault ? 'Yes' : 'No') },
        { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
        { label: 'Address', render: (item) => item.address || '—' },
        { label: 'Description', render: (item) => item.description || '—' },
      ],
      form: {
        schema,
        fields: [
          {
            name: 'storeId',
            label: 'Store',
            kind: 'select',
            options: storeOptions,
            placeholder: 'Select store',
          },
          { name: 'name', label: 'Name', kind: 'text', placeholder: 'Main Warehouse' },
          { name: 'code', label: 'Code', kind: 'text', placeholder: 'MAIN_WH' },
          { name: 'address', label: 'Address', kind: 'text' },
          { name: 'isDefault', label: 'Default warehouse', kind: 'switch' },
          { name: 'isActive', label: 'Active', kind: 'switch' },
          { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
        ],
        defaultValues: (item) => ({
          storeId: item?.storeId ?? '',
          name: item?.name ?? '',
          code: item?.code ?? '',
          description: item?.description ?? '',
          address: item?.address ?? '',
          isDefault: item?.isDefault ?? false,
          isActive: item?.isActive ?? true,
        }),
        toInput: (values) => ({
          storeId: values.storeId,
          name: values.name,
          code: values.code,
          description: values.description || undefined,
          address: values.address || undefined,
          isDefault: values.isDefault,
          isActive: values.isActive,
        }),
      },
    }),
    [storeOptions],
  );

  return <ResourcePage config={config} />;
}
