import { createFileRoute } from '@tanstack/react-router';

import { AuditLogsPage } from '@/features/audit-logs';

export const Route = createFileRoute('/dashboard/audit-logs')({
  component: AuditLogsPage,
});
