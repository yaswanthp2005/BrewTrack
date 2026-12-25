import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { Badge } from '@/components/ui/badge'
import { DashboardSection } from '@/features/dashboard/components/dashboard-section'
import { useDashboardAttention } from '@/features/dashboard/hooks/use-dashboard'

const reasonLabels: Record<string, string> = {
  overdue_cleaning: 'Overdue cleaning',
  under_maintenance: 'Under maintenance',
  maintenance_due: 'Maintenance due',
  critical_issue: 'Critical issue',
}

export function AttentionSection() {
  const query = useDashboardAttention()

  if (query.isLoading) return <LoadingState rows={3} />

  const items = query.data ?? []

  return (
    <DashboardSection title="Machines requiring attention" href="/machines">
      {query.isError ? (
        <p className="text-destructive text-sm">Could not load this section.</p>
      ) : null}
      {!query.isLoading && items.length === 0 ? (
        <EmptyState title="Nothing urgent" description="No machines need immediate attention." />
      ) : null}
      <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
        {items.map((row) => (
          <li key={row.machine_id} className="px-3 py-2.5">
            <Link
              to={`/machines/${row.machine_id}`}
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              {row.name}
            </Link>
            <p className="text-muted-foreground text-xs">
              {row.machine_code} · {row.location_name}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {row.reasons.map((r) => (
                <Badge key={r} variant="outline" className="text-[0.65rem] font-normal">
                  {reasonLabels[r] ?? r}
                </Badge>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </DashboardSection>
  )
}