import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { FormSelectField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/common/loading-state'
import { CleaningPhotoStrip } from '@/features/cleaning/components/cleaning-photo-strip'
import { CleaningChecklistsAdmin } from '@/features/cleaning/components/cleaning-checklists-admin'
import {
  useCleaningLogsInfinite,
} from '@/features/cleaning/hooks/use-cleaning'
import type { CleaningLogsFilter } from '@/features/cleaning/lib/cleaning-schemas'
import {
  CLEANING_TYPES,
  getCleaningTypeLabel,
  type CleaningType,
} from '@/features/cleaning/lib/cleaning-types'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'

const typeFilterOptions = [
  { value: 'all', label: 'All types' },
  ...CLEANING_TYPES.map((value) => ({
    value,
    label: getCleaningTypeLabel(value),
  })),
]

export function CleaningLogsPage() {
  const { hasPermission } = usePermissions()
  const isAdmin = hasPermission('route:machines-manage')

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [machineId, setMachineId] = useState<string>('all')
  const [locationId, setLocationId] = useState<string>('all')
  const [cleaningType, setCleaningType] = useState<CleaningLogsFilter['cleaningType']>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const filters: CleaningLogsFilter = useMemo(
    () => ({
      search: deferredSearch,
      machineId,
      locationId,
      cleaningType,
      dateFrom,
      dateTo,
    }),
    [deferredSearch, machineId, locationId, cleaningType, dateFrom, dateTo],
  )

  const logsQuery = useCleaningLogsInfinite(filters)
  const locationsQuery = useActiveLocations()
  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })

  const logs = useMemo(
    () => logsQuery.data?.pages.flatMap((p) => p.logs) ?? [],
    [logsQuery.data],
  )

  const machineOptions = [
    { value: 'all', label: 'All machines' },
    ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
      value: m.id,
      label: `${m.name} (${m.machine_code})`,
    })),
  ]

  const locationOptions = [
    { value: 'all', label: 'All locations' },
    ...(locationsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cleaning history"
        description="Completed cleaning logs across your fleet."
        actions={
          isAdmin ? (
            <Button size="sm" variant="outline" asChild>
              <Link to="/cleaning-schedules">Schedules</Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search machine name or code"
          aria-label="Search cleaning logs"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormSelectField
            id="filter-machine"
            label="Machine"
            options={machineOptions}
            value={machineId}
            onChange={(e) => setMachineId(e.target.value)}
          />
          <FormSelectField
            id="filter-location"
            label="Location"
            options={locationOptions}
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          />
          <FormSelectField
            id="filter-type"
            label="Cleaning type"
            options={typeFilterOptions}
            value={cleaningType}
            onChange={(e) =>
              setCleaningType(e.target.value as CleaningLogsFilter['cleaningType'])
            }
          />
          <FormTextDate
            id="dateFrom"
            label="From date"
            value={dateFrom}
            onChange={setDateFrom}
          />
          <FormTextDate
            id="dateTo"
            label="To date"
            value={dateTo}
            onChange={setDateTo}
          />
        </div>
      </div>

      {logsQuery.isLoading ? <LoadingState rows={4} /> : null}
      {logsQuery.isError ? (
        <ErrorState onRetry={() => void logsQuery.refetch()} />
      ) : null}

      {!logsQuery.isLoading && !logsQuery.isError && logs.length === 0 ? (
        <EmptyState title="No cleaning logs" description="Adjust filters or log cleaning from a machine page." />
      ) : null}

      <ul className="space-y-3">
        {logs.map((log) => {
          const performer =
            log.profiles?.full_name?.trim() || log.profiles?.email || 'Unknown'
          const completed = log.cleaning_log_items.filter((i) => i.is_completed).length
          const total = log.cleaning_log_items.length
          return (
            <li key={log.id} className="border-border bg-card rounded-lg border p-4 text-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <Link
                    to={`/machines/${log.machine_id}`}
                    className="font-medium hover:underline"
                  >
                    {log.machines.name}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    {log.machines.locations?.name ?? '—'} ·{' '}
                    {getCleaningTypeLabel(log.cleaning_type as CleaningType)}
                  </p>
                </div>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {formatMachineDate(log.cleaned_at)}
                </p>
              </div>
              <p className="text-muted-foreground mt-2 text-xs">
                Performed by {performer}
                {total > 0 ? ` · Checklist ${completed}/${total}` : null}
              </p>
              {log.notes ? (
                <p className="text-muted-foreground mt-2 text-xs">{log.notes}</p>
              ) : null}
              <CleaningPhotoStrip photos={log.attachments} className="mt-3" />
              {log.cleaning_log_items.length > 0 ? (
                <ul className="text-muted-foreground mt-2 space-y-0.5 text-xs">
                  {log.cleaning_log_items.map((item, index) => (
                    <li key={index}>
                      {item.is_completed ? '✓' : '○'}{' '}
                      {item.cleaning_checklists?.task_name ?? 'Checklist item'}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>

      {logsQuery.hasNextPage ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={logsQuery.isFetchingNextPage}
            onClick={() => void logsQuery.fetchNextPage()}
          >
            {logsQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        </div>
      ) : null}

      {isAdmin ? <CleaningChecklistsAdmin /> : null}
    </div>
  )
}

function FormTextDate({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-input bg-background h-9 w-full rounded-lg border px-3 text-sm"
      />
    </div>
  )
}