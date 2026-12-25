import { MapPin, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/common/loading-state'
import { LocationFormDialog } from '@/features/locations/components/location-form-dialog'
import {
  useCreateLocationMutation,
  useDeactivateLocationMutation,
  useLocationsList,
  useUpdateLocationMutation,
} from '@/features/locations/hooks/use-locations'
import type { Location } from '@/features/locations/api/locations-api'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { useMachinesByLocation } from '@/features/machines/hooks/use-machines'
import { formatLocationLabel } from '@/features/machines/lib/machine-format'

export function LocationsPage() {
  const { hasPermission } = usePermissions()
  const canManage = hasPermission('route:locations')

  const [search, setSearch] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Location | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<Location | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({ search, includeInactive }),
    [search, includeInactive],
  )

  const locationsQuery = useLocationsList(filters)
  const createMutation = useCreateLocationMutation()
  const updateMutation = useUpdateLocationMutation()
  const deactivateMutation = useDeactivateLocationMutation()

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(location: Location) {
    setEditing(location)
    setFormOpen(true)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Locations"
        description="Sites where machines are installed."
        actions={
          canManage ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              Add
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder="Search name, city, or address"
            aria-label="Search locations"
          />
        </div>
        {canManage ? (
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 rounded border"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />
            Show inactive
          </label>
        ) : null}
      </div>

      {locationsQuery.isLoading ? <LoadingState rows={3} /> : null}
      {locationsQuery.isError ? (
        <ErrorState onRetry={() => void locationsQuery.refetch()} />
      ) : null}

      {!locationsQuery.isLoading &&
      !locationsQuery.isError &&
      (locationsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No locations found"
          description={
            canManage
              ? 'Add your first site to start assigning machines.'
              : 'No active locations match your search.'
          }
          action={
            canManage ? (
              <Button onClick={openCreate}>Add location</Button>
            ) : undefined
          }
        />
      ) : null}

      <ul className="space-y-3">
        {locationsQuery.data?.map((location) => (
          <li key={location.id}>
            <article className="border-border bg-card rounded-lg border p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold">{location.name}</h2>
                    {!location.is_active ? (
                      <Badge variant="outline">Inactive</Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {formatLocationLabel(location.name, {
                      city: location.city,
                      state: location.state,
                    })}
                    {location.address ? ` · ${location.address}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setExpandedId((current) =>
                        current === location.id ? null : location.id,
                      )
                    }
                  >
                    Machines
                  </Button>
                  {canManage ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(location)}
                      >
                        Edit
                      </Button>
                      {location.is_active ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeactivateTarget(location)}
                        >
                          Deactivate
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>
              {expandedId === location.id ? (
                <LocationMachinesPanel locationId={location.id} />
              ) : null}
            </article>
          </li>
        ))}
      </ul>

      <LocationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmit={async (values) => {
          if (editing) {
            await updateMutation.mutateAsync({ id: editing.id, values })
            toast.success('Location updated')
          } else {
            await createMutation.mutateAsync(values)
            toast.success('Location added')
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title="Deactivate location?"
        description={`"${deactivateTarget?.name}" will be hidden from new assignments. Machines already here keep their records; move them to another active location when ready.`}
        confirmLabel="Deactivate"
        variant="destructive"
        onConfirm={async () => {
          if (!deactivateTarget) {
            return
          }
          try {
            await deactivateMutation.mutateAsync(deactivateTarget.id)
            toast.success('Location deactivated')
            setDeactivateTarget(null)
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : 'Unable to deactivate location.',
            )
          }
        }}
      />
    </div>
  )
}

function LocationMachinesPanel({ locationId }: { locationId: string }) {
  const machinesQuery = useMachinesByLocation(locationId)

  if (machinesQuery.isLoading) {
    return (
      <p className="text-muted-foreground mt-3 text-xs">Loading machines…</p>
    )
  }

  if (machinesQuery.isError) {
    return (
      <p className="text-destructive mt-3 text-xs">Unable to load machines.</p>
    )
  }

  const machines = machinesQuery.data ?? []

  if (machines.length === 0) {
    return (
      <p className="text-muted-foreground mt-3 text-xs">
        No machines assigned to this location.
      </p>
    )
  }

  return (
    <ul className="mt-3 space-y-1 border-t pt-3 text-sm">
      {machines.map((machine) => (
        <li key={machine.id}>
          <Link
            to={`/machines/${machine.id}`}
            className="text-primary hover:underline"
          >
            {machine.name}
          </Link>
          <span className="text-muted-foreground"> · {machine.machine_code}</span>
        </li>
      ))}
    </ul>
  )
}