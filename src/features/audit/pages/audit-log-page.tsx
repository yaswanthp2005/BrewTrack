import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { FormSelectField, FormTextField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { Button } from '@/components/ui/button'
import { fetchAuditLogs, type AuditAction } from '@/features/audit/api/audit-api'
import { formatMachineDate } from '@/features/machines/lib/machine-format'

const ACTION_OPTIONS: { value: AuditAction | 'all'; label: string }[] = [
  { value: 'all', label: 'All actions' },
  { value: 'machine_created', label: 'Machine created' },
  { value: 'machine_updated', label: 'Machine updated' },
  { value: 'machine_location_changed', label: 'Location changed' },
  { value: 'machine_status_changed', label: 'Status changed' },
  { value: 'cleaning_log_created', label: 'Cleaning logged' },
  { value: 'maintenance_record_created', label: 'Maintenance recorded' },
  { value: 'issue_assigned', label: 'Issue assigned' },
  { value: 'issue_resolved', label: 'Issue resolved' },
  { value: 'user_updated', label: 'User updated' },
  { value: 'role_changed', label: 'Role changed' },
]

export function AuditLogPage() {
  const [search, setSearch] = useState('')
  const [action, setAction] = useState<AuditAction | 'all'>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const filters = useMemo(
    () => ({
      search,
      action,
      dateFrom: dateFrom ? `${dateFrom}T00:00:00.000Z` : null,
      dateTo: dateTo ? `${dateTo}T23:59:59.999Z` : null,
    }),
    [search, action, dateFrom, dateTo],
  )

  const auditQuery = useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => fetchAuditLogs(filters),
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit log"
        description="Immutable record of important changes (administrators only)."
        actions={
          <Button variant="outline" size="sm" className="min-h-11" asChild>
            <Link to="/settings">Back</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search summary"
          aria-label="Search audit log"
        />
        <FormSelectField
          id="audit-action"
          label="Action"
          value={action}
          onChange={(e) => setAction(e.target.value as AuditAction | 'all')}
          options={ACTION_OPTIONS}
        />
        <FormTextField
          id="audit-from"
          label="From date"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <FormTextField
          id="audit-to"
          label="To date"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </div>

      {auditQuery.isLoading ? <LoadingState rows={5} /> : null}
      {auditQuery.isError ? (
        <ErrorState onRetry={() => void auditQuery.refetch()} />
      ) : null}

      <ul className="space-y-2">
        {(auditQuery.data ?? []).map((row) => {
          const actor =
            row.actor?.full_name?.trim() || row.actor?.email || 'System'
          return (
            <li
              key={row.id}
              className="border-border bg-card rounded-lg border px-4 py-3 text-sm"
            >
              <p className="font-medium">{row.summary}</p>
              <p className="text-muted-foreground mt-1 text-xs">
                {formatMachineDate(row.created_at)} · {actor} · {row.action}
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}