import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/common/loading-state'
import { MachineForm } from '@/features/machines/components/machine-form'
import {
  useMachine,
  useUpdateMachineMutation,
} from '@/features/machines/hooks/use-machines'
import type { MachineFormValues } from '@/features/machines/lib/machine-schemas'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'

export function MachineEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const machineQuery = useMachine(id)
  const locationsQuery = useActiveLocations()
  const updateMutation = useUpdateMachineMutation(id ?? '')

  async function handleSubmit(values: MachineFormValues) {
    if (!id) {
      return
    }
    try {
      const machine = await updateMutation.mutateAsync(values)
      toast.success('Machine updated', {
        description: `${machine.name} was saved.`,
      })
      navigate(`/machines/${id}`, { replace: true })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update the machine.',
      )
    }
  }

  if (machineQuery.isLoading || locationsQuery.isLoading) {
    return <LoadingState rows={3} />
  }

  if (machineQuery.isError || locationsQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void machineQuery.refetch()
          void locationsQuery.refetch()
        }}
      />
    )
  }

  if (!machineQuery.data) {
    return (
      <EmptyState
        title="Machine not found"
        action={
          <Button asChild>
            <Link to="/machines">Back to machines</Link>
          </Button>
        }
      />
    )
  }

  const locations = locationsQuery.data ?? []
  const current = machineQuery.data
  const formLocations = locations.some((loc) => loc.id === current.location_id)
    ? locations
    : [
        ...locations,
        { id: current.locations.id, name: current.locations.name },
      ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit machine"
        description={machineQuery.data.name}
        actions={
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/machines/${id}`}>Cancel</Link>
          </Button>
        }
      />
      <MachineForm
        initial={machineQuery.data}
        locations={formLocations}
        submitLabel="Save changes"
        isSubmitting={updateMutation.isPending}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/machines/${id}`)}
      />
    </div>
  )
}