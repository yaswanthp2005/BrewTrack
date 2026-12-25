import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { FormTextField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'

export function MachineNewPage() {
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    toast.success('Machine draft saved locally', {
      description: 'Persistence will connect to Supabase later.',
    })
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
      <form onSubmit={handleSubmit} className="mx-auto max-w-md space-y-4">
        <FormTextField
          id="name"
          name="name"
          label="Machine name"
          placeholder="Lobby espresso"
          required
        />
        <FormTextField
          id="serial"
          name="serial"
          label="Serial number"
          placeholder="BT-2024-0000"
          required
        />
        <FormTextField
          id="location"
          name="location"
          label="Location"
          placeholder="HQ · Building A"
          required
        />
        <Button type="submit" className="h-10 w-full sm:w-auto">
          Save machine
        </Button>
      </form>
    </div>
  )
}