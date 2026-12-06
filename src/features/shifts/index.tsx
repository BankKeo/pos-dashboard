import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Clock, Loader2, Plus, Search, Wallet } from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ListPagination } from '@/components/shared/list-pagination';
import { TableSkeleton } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { UnauthorizedState } from '@/components/shared/unauthorized-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSelectedStore } from '@/features/stores/selected-store-context';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useRegisterOptions } from '@/hooks/use-resource-options';
import { getApiErrorMessage, getApiErrorStatus } from '@/lib/api-error';
import { api } from '@/lib/axios';
import { createResourceApi } from '@/lib/resource-api';
import { formatAmount, formatDateTime } from '@/lib/utils';
import type { Schema } from '@/types/api-schema';

type Shift = Required<Schema<'Shift'>> & {
  cashier?: { id: string; name: string; username: string } | null;
  store?: { id: string; name: string; code: string } | null;
  register?: { id: string; name: string; code: string } | null;
};

const shiftsApi = createResourceApi<Shift>('/shifts');

export function ShiftsPage() {
  const { user } = useAuth();
  const { selectedStoreId } = useSelectedStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [registerFilter, setRegisterFilter] = useState('');
  const [openOpen, setOpenOpen] = useState(false);
  const [openRegisterId, setOpenRegisterId] = useState('');
  const [openingCash, setOpeningCash] = useState('0');
  const [openNote, setOpenNote] = useState('');
  const [closeTarget, setCloseTarget] = useState<Shift | null>(null);
  const [actualCash, setActualCash] = useState('');
  const [closeNote, setCloseNote] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const canView = user?.permissions.includes('shifts.view') ?? false;
  const canOpen = user?.permissions.includes('shifts.open') ?? false;
  const canClose = user?.permissions.includes('shifts.close') ?? false;
  const canCash = user?.permissions.includes('cash_transactions.view') ?? false;
  const registers = useRegisterOptions(selectedStoreId, canView);

  const currentShiftQuery = useQuery({
    queryKey: ['shifts', 'current'],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: Shift }>('/shifts/current', { signal });
      return data.data;
    },
    retry: false,
    enabled: canView,
  });

  const query = useQuery({
    queryKey: ['shifts', page, limit, debouncedSearch, status, registerFilter, selectedStoreId],
    queryFn: ({ signal }) =>
      shiftsApi.list(
        {
          page,
          limit,
          sortOrder: 'desc',
          sortBy: 'openedAt',
          search: debouncedSearch.trim() || undefined,
          status: status || undefined,
          registerId: registerFilter || undefined,
          storeId: selectedStoreId || undefined,
        },
        signal,
      ),
    enabled: canView,
  });

  const openMutation = useMutation({
    mutationFn: async () => {
      if (!openRegisterId) throw new Error('Select a register');
      await api.post('/shifts/open', {
        registerId: openRegisterId,
        openingCash: openingCash || '0',
        note: openNote || undefined,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['shifts'] });
      await currentShiftQuery.refetch();
      toast.success('Shift opened');
      setOpenOpen(false);
      setOpenNote('');
    },
    onError: (error) => {
      toast.error('Could not open shift', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      if (!closeTarget) throw new Error('No shift selected');
      if (!actualCash) throw new Error('Counted cash is required');
      await api.post(`/shifts/${closeTarget.id}/close`, {
        actualCash,
        note: closeNote || undefined,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['shifts'] });
      await currentShiftQuery.refetch();
      toast.success('Shift closed');
      setCloseTarget(null);
      setActualCash('');
      setCloseNote('');
    },
    onError: (error) => {
      toast.error('Could not close shift', {
        description: getApiErrorMessage(error, error instanceof Error ? error.message : undefined),
      });
    },
  });

  if (!canView) {
    return <UnauthorizedState />;
  }

  const shifts = query.data?.data ?? [];
  const currentShift = currentShiftQuery.data;
  const noCurrentShift = getApiErrorStatus(currentShiftQuery.error) === 404;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shifts"
        description="Open and close register shifts, count cash and review cash differences."
        actions={
          canOpen ? (
            <Button onClick={() => setOpenOpen(true)}>
              <Plus />
              Open shift
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-4" />
            Current shift
          </CardTitle>
          <CardDescription>Your active register shift.</CardDescription>
        </CardHeader>
        <CardContent>
          {currentShiftQuery.isPending ? (
            <div className="flex justify-center py-6">
              <Loader2 className="animate-spin" />
            </div>
          ) : currentShift ? (
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-muted-foreground text-xs">Shift</p>
                  <p className="font-mono text-sm">{currentShift.shiftNumber}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Register</p>
                  <p className="text-sm">{currentShift.register?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Opening cash</p>
                  <p className="text-sm">{formatAmount(currentShift.openingCash)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Expected cash</p>
                  <p className="text-sm font-medium">{formatAmount(currentShift.expectedCash)}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canCash ? (
                  <Button
                    variant="outline"
                    onClick={() => void navigate({ to: '/dashboard/finance/cash-transactions' })}
                  >
                    <Wallet />
                    Cash in/out
                  </Button>
                ) : null}
                {canClose ? (
                  <Button
                    onClick={() => {
                      setCloseTarget(currentShift);
                      setActualCash(currentShift.expectedCash);
                    }}
                  >
                    Close shift
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-muted-foreground text-sm">
                {noCurrentShift
                  ? 'You do not have an open shift.'
                  : getApiErrorMessage(currentShiftQuery.error)}
              </p>
              {canOpen ? (
                <Button onClick={() => setOpenOpen(true)}>
                  <Plus />
                  Open shift
                </Button>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 p-4 lg:flex-row">
          <div className="relative w-full lg:max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search shift number…"
              className="pl-9"
              aria-label="Search shifts"
            />
          </div>
          <Select
            value={registerFilter || 'all'}
            onValueChange={(value) => {
              setRegisterFilter(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px]" aria-label="Filter by register">
              <SelectValue placeholder="Register" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All registers</SelectItem>
              {registers.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status || 'all'}
            onValueChange={(value) => {
              setStatus(value === 'all' ? '' : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[150px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {query.isPending ? (
          <div className="border-t p-4">
            <TableSkeleton rows={6} columns={7} />
          </div>
        ) : query.isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Could not load shifts"
              message={getApiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : shifts.length === 0 ? (
          <div className="border-t p-4">
            <EmptyState
              icon={Clock}
              title="No shifts found"
              description="Open a shift to start taking sales."
            />
          </div>
        ) : (
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shift</TableHead>
                  <TableHead>Register</TableHead>
                  <TableHead>Cashier</TableHead>
                  <TableHead>Opened</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Difference</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shifts.map((shift) => (
                  <TableRow key={shift.id}>
                    <TableCell className="font-mono text-xs">{shift.shiftNumber}</TableCell>
                    <TableCell>{shift.register?.name ?? '—'}</TableCell>
                    <TableCell>{shift.cashier?.name ?? '—'}</TableCell>
                    <TableCell>{formatDateTime(shift.openedAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={shift.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatAmount(shift.expectedCash)}</TableCell>
                    <TableCell className="text-right">{formatAmount(shift.actualCash)}</TableCell>
                    <TableCell className="text-right">
                      {formatAmount(shift.cashDifference)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${shift.shiftNumber}`}
                          >
                            <Clock />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {shift.status === 'OPEN' && canClose ? (
                            <DropdownMenuItem
                              onClick={() => {
                                setCloseTarget(shift);
                                setActualCash(shift.expectedCash);
                              }}
                            >
                              Close shift
                            </DropdownMenuItem>
                          ) : null}
                          {canCash ? (
                            <DropdownMenuItem
                              onClick={() =>
                                void navigate({
                                  to: '/dashboard/finance/cash-transactions',
                                })
                              }
                            >
                              Cash in/out
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {query.data?.meta ? (
          <ListPagination
            meta={query.data.meta}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        ) : null}
      </Card>

      <Dialog open={openOpen} onOpenChange={setOpenOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Open shift</DialogTitle>
            <DialogDescription>Select a register and enter the opening cash.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Register</Label>
              <Select value={openRegisterId} onValueChange={setOpenRegisterId}>
                <SelectTrigger aria-label="Register">
                  <SelectValue placeholder="Select register" />
                </SelectTrigger>
                <SelectContent>
                  {registers.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift-opening-cash">Opening cash</Label>
              <Input
                id="shift-opening-cash"
                type="number"
                step="0.01"
                min="0"
                value={openingCash}
                onChange={(event) => setOpeningCash(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift-open-note">Note</Label>
              <Textarea
                id="shift-open-note"
                value={openNote}
                onChange={(event) => setOpenNote(event.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpenOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => openMutation.mutate()} disabled={openMutation.isPending}>
                {openMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Open shift
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={closeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCloseTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Close shift</DialogTitle>
            <DialogDescription>
              {closeTarget?.shiftNumber} · expected {formatAmount(closeTarget?.expectedCash)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shift-actual-cash">Counted cash</Label>
              <Input
                id="shift-actual-cash"
                type="number"
                step="0.01"
                min="0"
                value={actualCash}
                onChange={(event) => setActualCash(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift-close-note">Note</Label>
              <Textarea
                id="shift-close-note"
                value={closeNote}
                onChange={(event) => setCloseNote(event.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCloseTarget(null)}>
                Cancel
              </Button>
              <Button onClick={() => closeMutation.mutate()} disabled={closeMutation.isPending}>
                {closeMutation.isPending ? <Loader2 className="animate-spin" /> : null}
                Close shift
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
