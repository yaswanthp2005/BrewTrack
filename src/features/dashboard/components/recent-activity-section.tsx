import { Link } from 'react-router-dom'

import { LoadingState } from '@/components/common/loading-state'
import { DashboardSection } from '@/features/dashboard/components/dashboard-section'
import { useDashboardRecentActivity } from '@/features/dashboard/hooks/use-dashboard'
import { formatMachineDate } from '@/features/machines/lib/machine-format'

const kindLabels: Record<string, string> = {
  cleaning: 'Cleaning',
  maintenance: 'Maintenance',
  issue: 'Issue',
  status_change: 'Status',
}

export function RecentActivitySection() {
  const query = useDashboardRecentActivity()

  if (query.isLoading) return <LoadingState rows={4} />

  const rows = query.data ?? []

  return (
    <DashboardSection title="Recent activity">
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">No recent activity yet.</p>
      ) : null}
      <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
        {rows.map((row) => (
          <li key={`${row.kind}-${row.id}`} className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-muted-foreground text-[0.65rem] font-medium uppercase tracking-wide">
                {kindLabels[row.kind] ?? row.kind}
              </p>
              <Link
                to={`/machines/${row.machine_id}`}
                className="font-medium hover:underline"
              >
                {row.machine_name}
              </Link>
              <p className="text-muted-foreground truncate text-xs">{row.detail}</p>
            </div>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {formatMachineDate(row.at)}
            </span>
          </li>
        ))}
      </ul>
    </DashboardSection>
  )
}