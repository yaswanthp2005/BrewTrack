import { Link } from 'react-router-dom'

import { StatusBadge } from '@/components/common/status-badge'
import { formatMachineDate, formatLocationLabel } from '@/features/machines/lib/machine-format'
import { deriveMachineBadgeStatus } from '@/features/machines/lib/machine-status'
import type { MachineWithRelations } from '@/features/machines/types'

type MachineCardProps = {
  machine: MachineWithRelations
}

export function MachineCard({ machine }: MachineCardProps) {
  const badgeStatus = deriveMachineBadgeStatus(
    machine.status,
    machine.next_cleaning_at,
  )
  const locationLabel = formatLocationLabel(machine.locations.name, {
    city: machine.locations.city,
    state: machine.locations.state,
  })

  return (
    <Link
      to={`/machines/${machine.id}`}
      className="border-border bg-card focus-visible:ring-ring flex flex-col gap-2 rounded-lg border p-3 outline-none focus-visible:ring-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{machine.name}</p>
          <p className="text-muted-foreground truncate text-xs">
            {machine.machine_code} · {machine.machine_models.brand}{' '}
            {machine.machine_models.model_name}
          </p>
        </div>
        <StatusBadge status={badgeStatus} className="shrink-0" />
      </div>
      <p className="text-muted-foreground text-xs">{locationLabel}</p>
      <dl className="text-muted-foreground grid grid-cols-2 gap-x-2 gap-y-1 text-[0.7rem]">
        <div>
          <dt className="inline">Last cleaned: </dt>
          <dd className="text-foreground inline font-medium">
            {formatMachineDate(machine.last_cleaned_at)}
          </dd>
        </div>
        <div>
          <dt className="inline">Next due: </dt>
          <dd className="text-foreground inline font-medium">
            {formatMachineDate(machine.next_cleaning_at)}
          </dd>
        </div>
      </dl>
    </Link>
  )
}