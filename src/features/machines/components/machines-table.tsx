import { Link } from 'react-router-dom'

import { StatusBadge } from '@/components/common/status-badge'
import { formatMachineDate, formatLocationLabel } from '@/features/machines/lib/machine-format'
import { deriveMachineBadgeStatus } from '@/features/machines/lib/machine-status'
import type { MachineWithRelations } from '@/features/machines/types'

type MachinesTableProps = {
  machines: MachineWithRelations[]
}

export function MachinesTable({ machines }: MachinesTableProps) {
  return (
    <div className="border-border hidden overflow-x-auto rounded-lg border md:block">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead className="bg-muted/40 text-muted-foreground text-left text-xs font-medium tracking-wide uppercase">
          <tr>
            <th className="px-3 py-2.5">Machine</th>
            <th className="px-3 py-2.5">Code</th>
            <th className="px-3 py-2.5">Brand / model</th>
            <th className="px-3 py-2.5">Location</th>
            <th className="px-3 py-2.5">Last cleaned</th>
            <th className="px-3 py-2.5">Next due</th>
            <th className="px-3 py-2.5">Status</th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {machines.map((machine) => {
            const badgeStatus = deriveMachineBadgeStatus(
              machine.status,
              machine.next_cleaning_at,
            )
            const locationLabel = formatLocationLabel(machine.locations.name, {
              city: machine.locations.city,
              state: machine.locations.state,
            })
            return (
              <tr key={machine.id} className="hover:bg-muted/30">
                <td className="px-3 py-2.5 font-medium">
                  <Link
                    to={`/machines/${machine.id}`}
                    className="focus-visible:ring-ring rounded-sm outline-none focus-visible:ring-2"
                  >
                    {machine.name}
                  </Link>
                </td>
                <td className="text-muted-foreground px-3 py-2.5 font-mono text-xs">
                  {machine.machine_code}
                </td>
                <td className="px-3 py-2.5">
                  {machine.machine_models.brand} {machine.machine_models.model_name}
                </td>
                <td className="text-muted-foreground px-3 py-2.5">{locationLabel}</td>
                <td className="px-3 py-2.5 tabular-nums">
                  {formatMachineDate(machine.last_cleaned_at)}
                </td>
                <td className="px-3 py-2.5 tabular-nums">
                  {formatMachineDate(machine.next_cleaning_at)}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={badgeStatus} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}