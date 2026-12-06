import { useQuery } from '@tanstack/react-query';
import { Activity, Database, HeartPulse, RefreshCw, Server, Timer } from 'lucide-react';

import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { Spinner } from '@/components/shared/loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatDateTime } from '@/lib/utils';
import { fetchHealthProbe } from './api';

export function HealthPage() {
  const healthQuery = useQuery({
    queryKey: ['health', 'liveness'],
    queryFn: () => fetchHealthProbe('/health'),
    refetchInterval: 30_000,
    retry: 1,
  });

  const readinessQuery = useQuery({
    queryKey: ['health', 'readiness'],
    queryFn: () => fetchHealthProbe('/ready'),
    refetchInterval: 30_000,
    retry: 1,
  });

  const isFetching = healthQuery.isFetching || readinessQuery.isFetching;
  const refresh = () => {
    void healthQuery.refetch();
    void readinessQuery.refetch();
  };

  const health = healthQuery.data;
  const readiness = readinessQuery.data;
  const bothFailed = healthQuery.isError && readinessQuery.isError;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Health"
        description="Live status of the API and database. No sensitive system details are shown."
        actions={
          <Button variant="outline" onClick={refresh} disabled={isFetching}>
            {isFetching ? <Spinner /> : <RefreshCw />}
            Refresh
          </Button>
        }
      />

      {bothFailed ? (
        <ErrorState
          title="API unavailable"
          message={getApiErrorMessage(
            healthQuery.error,
            'The dashboard could not reach the API health probes.',
          )}
          onRetry={refresh}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Server className="text-muted-foreground size-4" />
                API liveness
              </CardTitle>
              <CardDescription>Application process probe</CardDescription>
            </div>
            <Badge variant={health?.status === 'ok' ? 'success' : 'destructive'}>
              {health?.status ?? (healthQuery.isError ? 'unavailable' : 'checking')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground flex items-center gap-2">
                <Activity className="size-3.5" />
                Status
              </span>
              <span>{health?.status ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground flex items-center gap-2">
                <Timer className="size-3.5" />
                Uptime
              </span>
              <span>
                {typeof health?.uptime === 'number'
                  ? `${Math.floor(health.uptime / 60)}m ${Math.floor(health.uptime % 60)}s`
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Checked</span>
              <span>{health?.timestamp ? formatDateTime(health.timestamp) : '—'}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Database className="text-muted-foreground size-4" />
                Database readiness
              </CardTitle>
              <CardDescription>PostgreSQL connectivity probe</CardDescription>
            </div>
            <Badge variant={readiness?.status === 'ready' ? 'success' : 'destructive'}>
              {readiness?.status ?? (readinessQuery.isError ? 'unavailable' : 'checking')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground flex items-center gap-2">
                <HeartPulse className="size-3.5" />
                Database
              </span>
              <span>{readiness?.database ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Checked</span>
              <span>{readiness?.timestamp ? formatDateTime(readiness.timestamp) : '—'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Probe details</CardTitle>
          <CardDescription>Raw non-sensitive responses from /health and /ready.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-muted-foreground mb-2 text-xs">GET /health</p>
            <pre className="bg-muted max-h-56 overflow-auto rounded-md p-3 text-xs">
              {JSON.stringify(health ?? { error: 'Unavailable' }, null, 2)}
            </pre>
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">GET /ready</p>
            <pre className="bg-muted max-h-56 overflow-auto rounded-md p-3 text-xs">
              {JSON.stringify(readiness ?? { error: 'Unavailable' }, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
