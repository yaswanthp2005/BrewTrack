import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { getSampleMachine } from '@/features/machines/data/sample-machines'

export function MachineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const machine = id ? getSampleMachine(id) : undefined

  if (!machine) {
    return (
      <EmptyState
        title="Machine not found"
        description="This ID is not in the sample data set."
        action={
          <Button asChild>
            <Link to="/machines">Back to machines</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
        <Link to="/machines">
          <ArrowLeft className="size-4" />
          Machines
        </Link>
      </Button>
      <PageHeader
        title={machine.name}
        description={machine.location}
        actions={<StatusBadge status={machine.status} />}
      />
      <dl className="border-border bg-card divide-border grid gap-3 rounded-lg border p-4 text-sm">
        <DetailItem label="Machine ID" value={machine.id} />
        <DetailItem label="Last cleaned" value={machine.lastCleanedLabel} />
        <DetailItem label="Status" value={<StatusBadge status={machine.status} />} />
      </dl>
    </div>
  )
}

function DetailItem({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}