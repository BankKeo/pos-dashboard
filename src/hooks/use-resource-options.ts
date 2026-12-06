import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import type { ResourceOption } from '@/components/shared/resource-page';
import { createResourceApi } from '@/lib/resource-api';
import type { Schema } from '@/types/api-schema';

type Product = Required<Schema<'Product'>> & {
  tax?: {
    id: string;
    name: string;
    code: string;
    rate: string;
    type: 'PERCENTAGE' | 'FIXED';
    isInclusive: boolean;
  } | null;
};
type Warehouse = Required<Schema<'Warehouse'>>;
type Supplier = Required<Schema<'Supplier'>>;
type Register = Required<Schema<'Register'>>;
type Customer = Required<Schema<'Customer'>>;

const productsApi = createResourceApi<Product>('/products');
const warehousesApi = createResourceApi<Warehouse>('/warehouses');
const suppliersApi = createResourceApi<Supplier>('/suppliers');
const registersApi = createResourceApi<Register>('/registers');
const customersApi = createResourceApi<Customer>('/customers');

function toOptions(
  items: Array<{ id: string; name: string; sku?: string; code?: string }>,
): ResourceOption[] {
  return items.map((item) => ({
    label: item.sku
      ? `${item.name} (${item.sku})`
      : item.code
        ? `${item.name} (${item.code})`
        : item.name,
    value: item.id,
  }));
}

export function useProductOptions(enabled = true) {
  const query = useQuery({
    queryKey: ['products', 'options', 'active'],
    queryFn: ({ signal }) =>
      productsApi.list(
        {
          page: 1,
          limit: 100,
          sortBy: 'name',
          sortOrder: 'asc',
          isActive: 'true',
          isTrackInventory: 'true',
        },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled,
  });

  return {
    query,
    products: query.data?.data ?? [],
    options: useMemo(() => toOptions(query.data?.data ?? []), [query.data]),
  };
}

export function useWarehouseOptions(storeId?: string, enabled = true) {
  const query = useQuery({
    queryKey: ['warehouses', 'options', storeId ?? 'all'],
    queryFn: ({ signal }) =>
      warehousesApi.list(
        {
          page: 1,
          limit: 100,
          sortBy: 'name',
          sortOrder: 'asc',
          storeId: storeId || undefined,
          isActive: 'true',
        },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled,
  });

  return {
    query,
    warehouses: query.data?.data ?? [],
    options: useMemo(() => toOptions(query.data?.data ?? []), [query.data]),
  };
}

export function useSupplierOptions(enabled = true) {
  const query = useQuery({
    queryKey: ['suppliers', 'options'],
    queryFn: ({ signal }) =>
      suppliersApi.list(
        { page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc', isActive: 'true' },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled,
  });

  return {
    query,
    suppliers: query.data?.data ?? [],
    options: useMemo(() => toOptions(query.data?.data ?? []), [query.data]),
  };
}

export function useRegisterOptions(storeId?: string, enabled = true) {
  const query = useQuery({
    queryKey: ['registers', 'options', storeId ?? 'all'],
    queryFn: ({ signal }) =>
      registersApi.list(
        {
          page: 1,
          limit: 100,
          sortBy: 'name',
          sortOrder: 'asc',
          storeId: storeId || undefined,
          isActive: 'true',
        },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled,
  });

  return {
    query,
    registers: query.data?.data ?? [],
    options: useMemo(() => toOptions(query.data?.data ?? []), [query.data]),
  };
}

export function useCustomerOptions(enabled = true) {
  const query = useQuery({
    queryKey: ['customers', 'options'],
    queryFn: ({ signal }) =>
      customersApi.list(
        { page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc', isActive: 'true' },
        signal,
      ),
    staleTime: 5 * 60_000,
    enabled,
  });

  return {
    query,
    customers: query.data?.data ?? [],
    options: useMemo(() => toOptions(query.data?.data ?? []), [query.data]),
  };
}
