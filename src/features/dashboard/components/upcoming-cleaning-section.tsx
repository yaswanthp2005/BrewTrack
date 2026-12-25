import { Link } from 'react-router-dom'

import { LoadingState } from '@/components/common/loading-state'
import { Badge } from '@/components/ui/badge'
import { DashboardSection } from '@/features/dashboard/components/dashboard-section'
import { useDashboardUpcomingCleaning } from '@/features/dashboard/hooks/use-dashboard'
import { getCleaningTypeLabel } from '@/features/cleaning/lib/cleaning-types'
import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { cn } from '@/lib/utils'

const statusTone: Record<string, string> = {
  overdue: 'border-destructive/40 text-destructive',
  due_today: 'border-warning/40 text-warning-foreground',
  upcoming: 'border-border text-muted-foreground',
}

export function UpcomingCleaningSection({ staffOnly = false }: { staffOnly?: boolean }) {
  const query = useDashboardUpcomingCleaning(staffOnly)

  if (query.isLoading) return <LoadingState rows={3} />

  const rows = query.data ?? []

  return (
    <DashboardSection title="Upcoming cleaning" href="/cleaning-logs">
      {query.isError ? (
        <p className="text-muted-foreground text-sm">
          Apply the dashboard-analytics database patch to load schedule rows.
        </p>
      ) : null}
      {rows.length === 0 && !query.isError ? (
        <p className="text-muted-foreground text-sm">No upcoming cleaning scheduled.</p>
      ) : null}
      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={`${row.machine_id}-${row.cleaning_type}`}
            className="border-border bg-card rounded-lg border p-3 text-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/machines/${row.machine_id}/clean`}
                  className="font-medium hover:underline"
                >
                  {row.name}
                </Link>
                <p className="text-muted-foreground text-xs">
                  {row.machine_code} · {row.location_name}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {getCleaningTypeLabel(row.cleaning_type as CleaningType)}
                  {row.assignee_name ? ` · ${row.assignee_name}` : ' · Unassigned'}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-xs tabular-nums">
                  {formatMachineDate(row.due_at)}
                </span>
                <Badge
                  variant="outline"
                  className={cn('text-[0.65rem] capitalize', statusTone[row.status_label])}
                >
                  {row.status_label.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </DashboardSection>
  )
}