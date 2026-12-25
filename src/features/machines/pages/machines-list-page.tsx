import { Plus } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { FilterControls } from '@/components/common/filter-controls'
import { FormSelectField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { Button } from '@/components/ui/button'
import { MachineCard } from '@/features/machines/components/machine-card'
import { MachinesTable } from '@/features/machines/components/machines-table'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'
import {
  DB_MACHINE_STATUS_VALUES,
  DB_STATUS_LABELS,
} from '@/features/machines/lib/machine-status'
import type { DbMachineStatusFilter, MachinesListFilters } from '@/features/machines/types'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'
import { LoadingState } from '@/components/common/loading-state'

const statusFilterOptions: { value: DbMachineStatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...DB_MACHINE_STATUS_VALUES.map((value) => ({
    value,
    label: DB_STATUS_LABELS[value],
  })),
]

export function MachinesListPage() {
  const { hasPermission } = usePermissions()
  const canAddMachine = hasPermission('route:machines-manage')

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [locationId, setLocationId] = useState<string>('all')
  const [status, setStatus] = useState<DbMachineStatusFilter>('all')

  const filters: MachinesListFilters = useMemo(
    () => ({
      search: deferredSearch,
      locationId: locationId === 'all' ? 'all' : locationId,
      status,
    }),
    [deferredSearch, locationId, status],
  )

  const locationsQuery = useActiveLocations()
  const machinesQuery = useMachinesInfinite(filters)

  const machines = useMemo(
    () => machinesQuery.data?.pages.flatMap((page) => page.machines) ?? [],
    [machinesQuery.data],
  )

  const locationOptions = [
    { value: 'all', label: 'All locations' },
    ...(locationsQuery.data ?? []).map((location) => ({
      value: location.id,
      label: location.name,
    })),
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Machines"
        description="Fleet overview across your locations."
        actions={
          canAddMachine ? (
            <Button size="sm" asChild>
              <Link to="/machines/new">
                <Plus className="size-4" />
                Add
              </Link>
            </Button>
          ) : undefined
        }
      />
      <div className="space-y-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search code, name, brand, or model"
          aria-label="Search machines"
        />
        <MachineListFilters
          locationId={locationId}
          onLocationChange={setLocationId}
          locationOptions={locationOptions}
          status={status}
          onStatusChange={setStatus}
          locationsLoading={locationsQuery.isLoading}
        />
      </div>

      {machinesQuery.isLoading ? <LoadingState rows={4} /> : null}

      {machinesQuery.isError ? (
        <ErrorState
          message="We could not load machines. Check your connection and try again."
          onRetry={() => void machinesQuery.refetch()}
        />
      ) : null}

      {!machinesQuery.isLoading &&
      !machinesQuery.isError &&
      machines.length === 0 ? (
        <EmptyState
          title="No machines found"
          description="Try adjusting search or filters, or add a machine if you are an administrator."
          action={
            canAddMachine ? (
              <Button asChild>
                <Link to="/machines/new">Add machine</Link>
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {machines.length > 0 ? (
        <>
          <ul className="grid gap-3 md:hidden">
            {machines.map((machine) => (
              <li key={machine.id}>
                <MachineCard machine={machine} />
              </li>
            ))}
          </ul>
          <MachinesTable machines={machines} />
        </>
      ) : null}

      {machinesQuery.hasNextPage ? (
        <LoadMoreButton
          isFetching={machinesQuery.isFetchingNextPage}
          onLoadMore={() => void machinesQuery.fetchNextPage()}
        />
      ) : null}
    </div>
  )
}

function MachineListFilters({
  locationId,
  onLocationChange,
  locationOptions,
  status,
  onStatusChange,
  locationsLoading,
}: {
  locationId: string
  onLocationChange: (value: string) => void
  locationOptions: { value: string; label: string }[]
  status: DbMachineStatusFilter
  onStatusChange: (value: DbMachineStatusFilter) => void
  locationsLoading: boolean
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <FormSelectField
        id="filter-location"
        label="Location"
        options={locationOptions}
        value={locationId}
        disabled={locationsLoading}
        onChange={(event) => onLocationChange(event.target.value)}
      />
      <div className="space-y-1.5">
        <span className="text-sm font-medium">Status</span>
        <FilterControls
          options={statusFilterOptions}
          value={status}
          onChange={onStatusChange}
          ariaLabel="Filter by operational status"
        />
      </div>
    </div>
  )
}

function LoadMoreButton({
  isFetching,
  onLoadMore,
}: {
  isFetching: boolean
  onLoadMore: () => void
}) {
  return (
    <div className="flex justify-center pt-2">
      <Button
        type="button"
        variant="outline"
        onClick={onLoadMore}
        disabled={isFetching}
      >
        {isFetching ? 'Loading…' : 'Load more'}
      </Button>
    </div>
  )
}