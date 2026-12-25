import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { FormSelectField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { PriorityBadge } from '@/components/common/priority-badge'
import { SearchInput } from '@/components/common/search-input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LoadingState } from '@/components/common/loading-state'
import { useIssuesInfinite } from '@/features/issues/hooks/use-issues'
import type { IssuesListFilters } from '@/features/issues/lib/issue-schemas'
import {
  ISSUE_PRIORITIES,
  ISSUE_PRIORITY_LABELS,
  ISSUE_STATUSES,
  ISSUE_STATUS_LABELS,
} from '@/features/issues/lib/issue-labels'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'

export function IssuesListPage() {
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [machineId, setMachineId] = useState('all')
  const [locationId, setLocationId] = useState('all')
  const [priority, setPriority] = useState<IssuesListFilters['priority']>('all')
  const [status, setStatus] = useState<IssuesListFilters['status']>('all')

  const filters = useMemo(
    () => ({
      search: deferredSearch,
      machineId,
      locationId,
      priority,
      status,
    }),
    [deferredSearch, machineId, locationId, priority, status],
  )

  const issuesQuery = useIssuesInfinite(filters)
  const locationsQuery = useActiveLocations()
  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })

  const issues = useMemo(
    () => issuesQuery.data?.pages.flatMap((p) => p.issues) ?? [],
    [issuesQuery.data],
  )

  return (
    <div className="space-y-4">
      <PageHeader title="Issues" description="Reported machine problems and follow-up." />
      <SearchInput
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder="Search title or machine"
        aria-label="Search issues"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <FormSelectField
          id="iss-machine"
          label="Machine"
          value={machineId}
          onChange={(e) => setMachineId(e.target.value)}
          options={[
            { value: 'all', label: 'All machines' },
            ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
              value: m.id,
              label: m.name,
            })),
          ]}
        />
        <FormSelectField
          id="iss-location"
          label="Location"
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          options={[
            { value: 'all', label: 'All locations' },
            ...(locationsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
          ]}
        />
        <FormSelectField
          id="iss-priority"
          label="Priority"
          value={priority}
          onChange={(e) =>
            setPriority(e.target.value as IssuesListFilters['priority'])
          }
          options={[
            { value: 'all', label: 'All priorities' },
            ...ISSUE_PRIORITIES.map((p) => ({
              value: p,
              label: ISSUE_PRIORITY_LABELS[p],
            })),
          ]}
        />
        <FormSelectField
          id="iss-status"
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as IssuesListFilters['status'])}
          options={[
            { value: 'all', label: 'All statuses' },
            ...ISSUE_STATUSES.map((s) => ({
              value: s,
              label: ISSUE_STATUS_LABELS[s],
            })),
          ]}
        />
      </div>

      {issuesQuery.isLoading ? <LoadingState rows={4} /> : null}
      {issuesQuery.isError ? (
        <ErrorState onRetry={() => void issuesQuery.refetch()} />
      ) : null}
      {!issuesQuery.isLoading && issues.length === 0 ? (
        <EmptyState title="No issues found" description="Adjust filters or report from a machine profile." />
      ) : null}

      <ul className="space-y-3">
        {issues.map((issue) => (
          <li key={issue.id}>
            <Link
              to={`/issues/${issue.id}`}
              className="border-border bg-card flex flex-col gap-2 rounded-lg border p-3 text-sm hover:bg-muted/30"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium leading-snug">{issue.title}</span>
                <PriorityBadge priority={issue.priority} />
              </div>
              <p className="text-muted-foreground text-xs">
                {issue.machines.name} · {issue.machines.locations?.name ?? '—'}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="outline">{ISSUE_STATUS_LABELS[issue.status]}</Badge>
                <span className="text-muted-foreground">
                  {formatMachineDate(issue.reported_at ?? issue.created_at)}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {issuesQuery.hasNextPage ? (
        <Button
          variant="outline"
          className="w-full"
          disabled={issuesQuery.isFetchingNextPage}
          onClick={() => void issuesQuery.fetchNextPage()}
        >
          Load more
        </Button>
      ) : null}
    </div>
  )
}