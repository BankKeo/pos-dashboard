import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { ActiveStatusBadge, ACTIVE_FILTER } from '@/components/shared/resource-badges';
import { ResourcePage, type ResourcePageConfig } from '@/components/shared/resource-page';
import { optionalText, requiredMoneyField, requiredText } from '@/lib/form-schemas';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDate } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type ProductRow = Required<Schema<'Product'>> & {
  category?: { id: string; name: string; code: string } | null;
  brand?: { id: string; name: string; code: string } | null;
  unit?: { id: string; name: string; code: string; abbreviation: string } | null;
  tax?: {
    id: string;
    name: string;
    code: string;
    rate: string;
    type: 'PERCENTAGE' | 'FIXED';
    isInclusive: boolean;
  } | null;
};

const schema = z.object({
  name: requiredText(200, 'Product name'),
  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required')
    .max(100)
    .regex(
      /^[A-Za-z0-9._-]+$/,
      'SKU may only contain letters, numbers, dots, dashes and underscores',
    ),
  barcode: optionalText(100, 'Barcode'),
  description: optionalText(4000, 'Description'),
  image: optionalText(500, 'Image URL'),
  categoryId: z.string().min(1, 'Category is required'),
  brandId: z.string(),
  unitId: z.string().min(1, 'Unit is required'),
  taxId: z.string(),
  costPrice: requiredMoneyField('Cost price'),
  sellingPrice: requiredMoneyField('Selling price'),
  isTrackInventory: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const api = createResourceApi<ProductRow>('/products');
const categoriesApi = createResourceApi<Required<Schema<'Category'>>>('/categories');
const brandsApi = createResourceApi<Required<Schema<'Brand'>>>('/brands');
const unitsApi = createResourceApi<Required<Schema<'Unit'>>>('/units');
const taxesApi = createResourceApi<Required<Schema<'Tax'>>>('/taxes');

function toOptions(items: Array<{ id: string; name: string; code?: string }>) {
  return items.map((item) => ({
    label: item.code ? `${item.name} (${item.code})` : item.name,
    value: item.id,
  }));
}

export function ProductsPage() {
  const optionsQuery = useQuery({
    queryKey: ['product-options'],
    queryFn: async ({ signal }) => {
      const [categories, brands, units, taxes] = await Promise.all([
        categoriesApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
        brandsApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
        unitsApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
        taxesApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
      ]);

      return {
        categories: categories.data,
        brands: brands.data,
        units: units.data,
        taxes: taxes.data,
      };
    },
    staleTime: 5 * 60_000,
  });

  const categoryOptions = useMemo(
    () => toOptions(optionsQuery.data?.categories ?? []),
    [optionsQuery.data],
  );
  const brandOptions = useMemo(
    () => toOptions(optionsQuery.data?.brands ?? []),
    [optionsQuery.data],
  );
  const unitOptions = useMemo(() => toOptions(optionsQuery.data?.units ?? []), [optionsQuery.data]);
  const taxOptions = useMemo(() => toOptions(optionsQuery.data?.taxes ?? []), [optionsQuery.data]);

  const config = useMemo<ResourcePageConfig<ProductRow, FormValues>>(
    () => ({
      key: 'products',
      entityName: 'Product',
      title: 'Products',
      description: 'Manage the catalog, pricing and tax settings for every product.',
      viewPermission: 'products.view',
      createPermission: 'products.create',
      updatePermission: 'products.update',
      deletePermission: 'products.delete',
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
          key: 'categoryId',
          label: 'category',
          allLabel: 'All categories',
          options: categoryOptions,
        },
        { key: 'brandId', label: 'brand', allLabel: 'All brands', options: brandOptions },
        {
          key: 'isTrackInventory',
          label: 'stock tracking',
          allLabel: 'All products',
          options: [
            { label: 'Tracked', value: 'true' },
            { label: 'Not tracked', value: 'false' },
          ],
        },
      ],
      columns: [
        {
          header: 'Product',
          render: (item) => (
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-muted-foreground font-mono text-xs">
                {item.sku}
                {item.barcode ? ` · ${item.barcode}` : ''}
              </p>
            </div>
          ),
        },
        { header: 'Category', render: (item) => item.category?.name ?? '—' },
        { header: 'Price', render: (item) => formatAmount(item.sellingPrice) },
        { header: 'Cost', render: (item) => formatAmount(item.costPrice) },
        {
          header: 'Stock',
          render: (item) => (item.isTrackInventory ? 'Tracked' : 'Not tracked'),
        },
        { header: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
      ],
      detailFields: [
        { label: 'Name', render: (item) => item.name },
        { label: 'SKU', render: (item) => item.sku },
        { label: 'Barcode', render: (item) => item.barcode || '—' },
        { label: 'Category', render: (item) => item.category?.name ?? '—' },
        { label: 'Brand', render: (item) => item.brand?.name ?? '—' },
        { label: 'Unit', render: (item) => item.unit?.name ?? '—' },
        { label: 'Tax', render: (item) => item.tax?.name ?? 'No tax' },
        { label: 'Cost price', render: (item) => formatAmount(item.costPrice) },
        { label: 'Selling price', render: (item) => formatAmount(item.sellingPrice) },
        {
          label: 'Stock tracking',
          render: (item) => (item.isTrackInventory ? 'Tracked' : 'Not tracked'),
        },
        { label: 'Status', render: (item) => <ActiveStatusBadge isActive={item.isActive} /> },
        { label: 'Created', render: (item) => formatDate(item.createdAt) },
        { label: 'Description', render: (item) => item.description || '—' },
      ],
      form: {
        schema,
        fields: [
          { name: 'name', label: 'Name', kind: 'text', placeholder: 'Cappuccino' },
          { name: 'sku', label: 'SKU', kind: 'text', placeholder: 'CAP_001' },
          { name: 'barcode', label: 'Barcode', kind: 'text', placeholder: '885000000001' },
          { name: 'image', label: 'Image URL', kind: 'text' },
          {
            name: 'categoryId',
            label: 'Category',
            kind: 'select',
            options: categoryOptions,
            placeholder: 'Select category',
          },
          {
            name: 'brandId',
            label: 'Brand',
            kind: 'select',
            options: brandOptions,
            emptyLabel: 'No brand',
          },
          {
            name: 'unitId',
            label: 'Unit',
            kind: 'select',
            options: unitOptions,
            placeholder: 'Select unit',
          },
          {
            name: 'taxId',
            label: 'Tax',
            kind: 'select',
            options: taxOptions,
            emptyLabel: 'No tax',
          },
          {
            name: 'costPrice',
            label: 'Cost price',
            kind: 'number',
            step: '0.01',
            placeholder: '0.00',
          },
          {
            name: 'sellingPrice',
            label: 'Selling price',
            kind: 'number',
            step: '0.01',
            placeholder: '0.00',
          },
          { name: 'isTrackInventory', label: 'Track inventory', kind: 'switch' },
          { name: 'isActive', label: 'Active', kind: 'switch' },
          { name: 'description', label: 'Description', kind: 'textarea', span: 2 },
        ],
        defaultValues: (item) => ({
          name: item?.name ?? '',
          sku: item?.sku ?? '',
          barcode: item?.barcode ?? '',
          description: item?.description ?? '',
          image: item?.image ?? '',
          categoryId: item?.categoryId ?? '',
          brandId: item?.brandId ?? '',
          unitId: item?.unitId ?? '',
          taxId: item?.taxId ?? '',
          costPrice: item?.costPrice ?? '0',
          sellingPrice: item?.sellingPrice ?? '0',
          isTrackInventory: item?.isTrackInventory ?? true,
          isActive: item?.isActive ?? true,
        }),
        toInput: (values) => ({
          name: values.name,
          sku: values.sku,
          barcode: values.barcode || null,
          description: values.description || undefined,
          image: values.image || undefined,
          categoryId: values.categoryId,
          brandId: values.brandId || null,
          unitId: values.unitId,
          taxId: values.taxId || null,
          costPrice: values.costPrice,
          sellingPrice: values.sellingPrice,
          isTrackInventory: values.isTrackInventory,
          isActive: values.isActive,
        }),
      },
    }),
    [brandOptions, categoryOptions, taxOptions, unitOptions],
  );

  return <ResourcePage config={config} />;
}
