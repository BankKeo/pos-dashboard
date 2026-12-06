import { useMemo, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { Spinner } from '@/components/shared/loading';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { getApiErrorMessage } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import type { Schema } from '@/types/api-schema';

interface SettingsView {
  global: Record<string, unknown>;
  store?: Record<string, unknown>;
  effective: Record<string, unknown>;
}

type Tax = Required<Schema<'Tax'>>;
const taxesApi = createResourceApi<Tax>('/taxes');

const DATE_FORMATS = [
  { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
  { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
  { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
  { label: 'DD MMM YYYY', value: 'DD MMM YYYY' },
];

function toDraft(values: Record<string, unknown>): Record<string, string> {
  const stringValue = (value: unknown): string =>
    value === null || value === undefined ? '' : String(value);

  return {
    'app.name': stringValue(values['app.name']),
    'app.currency': stringValue(values['app.currency']),
    'app.timezone': stringValue(values['app.timezone']),
    'app.dateFormat': stringValue(values['app.dateFormat']),
    'app.timeFormat': stringValue(values['app.timeFormat']),
    'app.defaultTaxId': stringValue(values['app.defaultTaxId']),
    'receipt.footer': stringValue(values['receipt.footer']),
    'inventory.lowStockThreshold': stringValue(values['inventory.lowStockThreshold']),
  };
}

function SettingsEditor({
  mode,
  storeId,
  values,
  canManage,
  taxOptions,
  storeName,
  onSaved,
}: {
  mode: 'global' | 'store';
  storeId?: string;
  values: Record<string, unknown>;
  canManage: boolean;
  taxOptions: Array<{ label: string; value: string }>;
  storeName?: string;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(() => toDraft(values));
  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        'app.name': draft['app.name'],
        'app.currency': draft['app.currency'].toUpperCase(),
        'app.timezone': draft['app.timezone'],
        'app.dateFormat': draft['app.dateFormat'],
        'app.timeFormat': draft['app.timeFormat'],
        'app.defaultTaxId': draft['app.defaultTaxId'] || null,
        'receipt.footer': draft['receipt.footer'],
        'inventory.lowStockThreshold': Number(draft['inventory.lowStockThreshold'] || 0),
      };

      const path = mode === 'global' ? '/settings' : `/settings/stores/${storeId}`;

      await api.put(path, { settings: payload });
    },
    onSuccess: () => {
      toast.success('Settings saved');
      onSaved();
    },
    onError: (error) => {
      toast.error('Could not save settings', { description: getApiErrorMessage(error) });
    },
  });

  const setValue = (key: string, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'global'
            ? 'Global settings'
            : `Store overrides${storeName ? ` · ${storeName}` : ''}`}
        </CardTitle>
        <CardDescription>
          {mode === 'global'
            ? 'Defaults applied to every store unless a store override exists.'
            : 'Values shown are the effective settings. Saving creates store-level overrides.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${mode}-app-name`}>Application name</Label>
            <Input
              id={`${mode}-app-name`}
              value={draft['app.name'] ?? ''}
              onChange={(event) => setValue('app.name', event.target.value)}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${mode}-currency`}>Currency</Label>
            <Input
              id={`${mode}-currency`}
              value={draft['app.currency'] ?? ''}
              onChange={(event) => setValue('app.currency', event.target.value.toUpperCase())}
              maxLength={3}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${mode}-timezone`}>Timezone</Label>
            <Input
              id={`${mode}-timezone`}
              value={draft['app.timezone'] ?? ''}
              onChange={(event) => setValue('app.timezone', event.target.value)}
              placeholder="UTC"
              disabled={!canManage}
            />
          </div>
          <div className="space-y-2">
            <Label>Date format</Label>
            <Select
              value={draft['app.dateFormat'] || 'YYYY-MM-DD'}
              onValueChange={(value) => setValue('app.dateFormat', value)}
              disabled={!canManage}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATE_FORMATS.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    {format.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Time format</Label>
            <Select
              value={draft['app.timeFormat'] || '24h'}
              onValueChange={(value) => setValue('app.timeFormat', value)}
              disabled={!canManage}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24-hour</SelectItem>
                <SelectItem value="12h">12-hour</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Default tax</Label>
            <Select
              value={draft['app.defaultTaxId'] || 'none'}
              onValueChange={(value) => setValue('app.defaultTaxId', value === 'none' ? '' : value)}
              disabled={!canManage}
            >
              <SelectTrigger>
                <SelectValue placeholder="No default tax" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No default tax</SelectItem>
                {taxOptions.map((tax) => (
                  <SelectItem key={tax.value} value={tax.value}>
                    {tax.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${mode}-low-stock`}>Low stock threshold</Label>
            <Input
              id={`${mode}-low-stock`}
              type="number"
              min={0}
              step={1}
              value={draft['inventory.lowStockThreshold'] ?? ''}
              onChange={(event) => setValue('inventory.lowStockThreshold', event.target.value)}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor={`${mode}-receipt-footer`}>Receipt footer</Label>
            <Textarea
              id={`${mode}-receipt-footer`}
              value={draft['receipt.footer'] ?? ''}
              onChange={(event) => setValue('receipt.footer', event.target.value)}
              placeholder="Thank you for visiting…"
              maxLength={500}
              disabled={!canManage}
            />
          </div>
        </div>

        {canManage ? (
          <div className="flex justify-end">
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save />}
              Save settings
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            You need the settings.manage permission to change settings.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const { selectedStore, selectedStoreId } = useSelectedStore();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'global' | 'store'>('global');
  const canView = user?.permissions.includes('settings.view') ?? false;
  const canManage = user?.permissions.includes('settings.manage') ?? false;

  const taxesQuery = useQuery({
    queryKey: ['taxes', 'options'],
    queryFn: ({ signal }) =>
      taxesApi.list({ page: 1, limit: 100, sortBy: 'name', sortOrder: 'asc' }, signal),
    staleTime: 5 * 60_000,
    enabled: canView,
  });

  const globalQuery = useQuery({
    queryKey: ['settings', 'global'],
    queryFn: async () => {
      const { data } = await api.get<{ data: SettingsView }>('/settings');
      return data.data;
    },
    enabled: canView,
  });

  const storeQuery = useQuery({
    queryKey: ['settings', 'store', selectedStoreId],
    queryFn: async () => {
      const { data } = await api.get<{ data: SettingsView }>(`/settings/stores/${selectedStoreId}`);
      return data.data;
    },
    enabled: canView && tab === 'store' && Boolean(selectedStoreId),
  });

  const taxOptions = useMemo(
    () =>
      (taxesQuery.data?.data ?? []).map((tax) => ({
        label: `${tax.name} (${tax.code})`,
        value: tax.id,
      })),
    [taxesQuery.data],
  );

  if (!canView) {
    return <UnauthorizedState />;
  }

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['settings'] });
    void queryClient.invalidateQueries({ queryKey: ['health'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure business defaults and store-level overrides."
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as 'global' | 'store')}>
        <TabsList>
          <TabsTrigger value="global">Global</TabsTrigger>
          <TabsTrigger value="store">Store overrides</TabsTrigger>
        </TabsList>

        <TabsContent value="global" className="mt-4">
          {globalQuery.isPending ? (
            <div className="flex justify-center py-16">
              <Spinner className="size-6" />
            </div>
          ) : globalQuery.isError ? (
            <ErrorState
              title="Could not load settings"
              message={getApiErrorMessage(globalQuery.error)}
              onRetry={() => void globalQuery.refetch()}
            />
          ) : globalQuery.data ? (
            <SettingsEditor
              key="global"
              mode="global"
              values={globalQuery.data.global}
              canManage={canManage}
              taxOptions={taxOptions}
              onSaved={invalidate}
            />
          ) : null}
        </TabsContent>

        <TabsContent value="store" className="mt-4">
          {!selectedStoreId ? (
            <EmptyState
              icon={Settings2}
              title="No store selected"
              description="Select a store from the header to manage store-level settings."
            />
          ) : storeQuery.isPending ? (
            <div className="flex justify-center py-16">
              <Spinner className="size-6" />
            </div>
          ) : storeQuery.isError ? (
            <ErrorState
              title="Could not load store settings"
              message={getApiErrorMessage(storeQuery.error)}
              onRetry={() => void storeQuery.refetch()}
            />
          ) : storeQuery.data ? (
            <SettingsEditor
              key={`store-${selectedStoreId}`}
              mode="store"
              storeId={selectedStoreId}
              values={storeQuery.data.effective}
              canManage={canManage}
              taxOptions={taxOptions}
              storeName={selectedStore?.name}
              onSaved={invalidate}
            />
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
