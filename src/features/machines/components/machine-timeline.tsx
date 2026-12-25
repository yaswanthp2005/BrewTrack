import { useQuery } from '@tanstack/react-query'

import { LoadingState } from '@/components/common/loading-state'
import { fetchMachineTimeline } from '@/features/machines/api/machine-timeline-api'
import { formatMachineDate } from '@/features/machines/lib/machine-format'

const kindLabels: Record<string, string> = {
  cleaning: 'Cleaning',
  maintenance: 'Maintenance',
  issue: 'Issue',
  downtime_start: 'Downtime',
  downtime_end: 'Back online',
  status_change: 'Status',
}

export function MachineTimeline({ machineId }: { machineId: string }) {
  const query = useQuery({
    queryKey: ['machine-timeline', machineId],
    queryFn: () => fetchMachineTimeline(machineId),
  })

  if (query.isLoading) return <LoadingState rows={3} />
  if (query.isError) {
    return (
      <p className="text-muted-foreground text-sm">
        Timeline unavailable. Apply the maintenance-issues database patch if this is a new
        install.
      </p>
    )
  }

  const entries = query.data ?? []
  if (entries.length === 0) {
    return <p className="text-muted-foreground text-sm">No activity recorded yet.</p>
  }

  return (
    <ol className="border-border relative space-y-0 border-l pl-4">
      {entries.map((entry) => (
        <li key={entry.id} className="pb-4">
          <span className="bg-primary absolute -left-1.5 mt-1.5 size-2.5 rounded-full" />
          <p className="text-xs font-medium tracking-wide uppercase">
            {kindLabels[entry.kind] ?? entry.kind}
          </p>
          <p className="text-sm font-medium">{entry.title}</p>
          {entry.subtitle ? (
            <p className="text-muted-foreground text-xs">{entry.subtitle}</p>
          ) : null}
          <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
            {formatMachineDate(entry.at)}
          </p>
        </li>
      ))}
    </ol>
  )
}