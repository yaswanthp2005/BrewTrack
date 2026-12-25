import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/common/loading-state'
import { MachineForm } from '@/features/machines/components/machine-form'
import { useCreateMachineMutation } from '@/features/machines/hooks/use-machines'
import { buildMachineScanUrl } from '@/lib/app-url'
import { createQrPngDataUrl } from '@/features/qr/lib/qr-image'
import type { MachineFormValues } from '@/features/machines/lib/machine-schemas'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'

export function MachineNewPage() {
  const navigate = useNavigate()
  const locationsQuery = useActiveLocations()
  const createMutation = useCreateMachineMutation()

  async function handleSubmit(values: MachineFormValues) {
    try {
      const machine = await createMutation.mutateAsync(values)
      void createQrPngDataUrl(buildMachineScanUrl(machine.machine_code))
      toast.success('Machine added', {
        description: `${machine.name} is registered. QR label is ready on the machine page.`,
      })
      navigate(`/machines/${machine.id}`, { replace: true })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to save the machine.',
      )
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add machine"
        description="Register a new unit to your fleet."
        actions={
          <Button variant="ghost" size="sm" asChild>
            <Link to="/machines">Cancel</Link>
          </Button>
        }
      />
      {locationsQuery.isLoading ? <LoadingState rows={2} /> : null}
      {locationsQuery.isError ? (
        <ErrorState
          message="Locations could not be loaded. A location is required to add a machine."
          onRetry={() => void locationsQuery.refetch()}
        />
      ) : null}
      {locationsQuery.data && locationsQuery.data.length === 0 ? (
        <ErrorState
          title="No active locations"
          message="Ask an administrator to add a location before registering machines."
        />
      ) : null}
      {locationsQuery.data && locationsQuery.data.length > 0 ? (
        <MachineForm
          locations={locationsQuery.data}
          submitLabel="Save machine"
          isSubmitting={createMutation.isPending}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/machines')}
        />
      ) : null}
    </div>
  )
}