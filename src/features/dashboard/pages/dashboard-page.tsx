import { ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { PageLoadingSkeleton } from '@/components/common/loading-state'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { formatRoleLabel } from '@/features/auth/lib/roles'
import {
  useMachineDashboardStats,
  useRecentlyCleanedMachines,
  useUpcomingCleaningMachines,
} from '@/features/machines/hooks/use-machines'
import { formatMachineDate, formatLocationLabel } from '@/features/machines/lib/machine-format'
import { deriveMachineBadgeStatus } from '@/features/machines/lib/machine-status'
import { cn } from '@/lib/utils'

export function DashboardPage() {
  const { profile } = useAuth()
  const statsQuery = useMachineDashboardStats()
  const recentQuery = useRecentlyCleanedMachines()
  const upcomingQuery = useUpcomingCleaningMachines()

  const greeting = getGreeting()
  const displayName = profile?.full_name?.trim() || profile?.email || 'there'
  const roleLabel = profile ? formatRoleLabel(profile.role) : ''

  if (statsQuery.isLoading) {
    return <PageLoadingSkeleton />
  }

  if (statsQuery.isError) {
    return (
      <ErrorState
        message="Dashboard metrics could not be loaded."
        onRetry={() => void statsQuery.refetch()}
      />
    )
  }

  const stats = statsQuery.data!
  if (!stats) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <p className="text-muted-foreground text-sm">{greeting}</p>
        <PageHeader
          title={displayName}
          description={roleLabel}
          className="pb-0"
          actions={
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
              <Link to="/settings">Settings</Link>
            </Button>
          }
        />
      </section>

      <section aria-label="Summary">
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <MetricTile label="Total machines" value={stats.total} />
          <MetricTile label="Operational" value={stats.operational} tone="success" />
          <MetricTile label="Cleaning due" value={stats.cleaningDue} tone="warning" />
          <MetricTile
            label="Under maintenance"
            value={stats.needsAttention}
            tone="danger"
          />
        </div>
      </section>

      <section className="space-y-3" aria-label="Quick actions">
        <SectionHeading title="Quick actions" />
        <ul className="grid gap-2 sm:grid-cols-3">
          <QuickAction
            href="/scan"
            label="Scan machine"
            description="Open the QR scanner for cleaning or lookup"
          />
          <QuickAction
            href="/machines"
            label="Browse machines"
            description="Search and filter the full catalogue"
          />
          <QuickAction
            href="/issues"
            label="Issues"
            description="Track reported machine problems"
          />
        </ul>
      </section>

      <Separator />

      <section className="space-y-3" aria-label="Recently cleaned">
        <div className="flex items-center justify-between gap-2">
          <SectionHeading title="Recently cleaned" />
          <Button variant="ghost" size="sm" className="h-8" asChild>
            <Link to="/machines">
              View all
              <ChevronRight className="size-4" />
            </Link>
          </Button>
        </div>
        {recentQuery.isLoading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : null}
        {recentQuery.data && recentQuery.data.length === 0 ? (
          <p className="text-muted-foreground text-sm">No cleaning logged yet.</p>
        ) : null}
        <ul className="divide-border border-border bg-card divide-y rounded-lg border">
          {(recentQuery.data ?? []).map((machine) => (
            <li key={machine.id}>
              <Link
                to={`/machines/${machine.id}`}
                className="focus-visible:ring-ring flex min-h-11 items-center justify-between gap-3 px-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{machine.name}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {formatLocationLabel(machine.locations.name, {
                      city: machine.locations.city,
                      state: machine.locations.state,
                    })}{' '}
                    · {formatMachineDate(machine.last_cleaned_at)}
                  </p>
                </div>
                <StatusBadge
                  status={deriveMachineBadgeStatus(
                    machine.status,
                    machine.next_cleaning_at,
                  )}
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3" aria-label="Upcoming cleaning">
        <SectionHeading title="Upcoming cleaning" />
        <ul className="space-y-2">
          {(upcomingQuery.data ?? []).map((machine) => {
            const due = machine.next_cleaning_at
              ? new Date(machine.next_cleaning_at).getTime()
              : null
            const isSoon =
              due !== null && due <= Date.now() + 2 * 24 * 60 * 60 * 1000
            return (
              <li
                key={machine.id}
                className="border-border bg-card flex items-start gap-3 rounded-lg border p-3"
              >
                <div
                  className={cn(
                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg',
                    isSoon
                      ? 'bg-warning/20 text-warning-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Sparkles className="size-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/machines/${machine.id}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {machine.name}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    {formatLocationLabel(machine.locations.name, {
                      city: machine.locations.city,
                      state: machine.locations.state,
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 text-xs font-medium tabular-nums',
                    isSoon ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {formatMachineDate(machine.next_cleaning_at)}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function QuickAction({
  href,
  label,
  description,
}: {
  href: string
  label: string
  description: string
}) {
  return (
    <li>
      <Link
        to={href}
        className="border-border bg-card hover:bg-muted/40 focus-visible:ring-ring flex min-h-11 flex-col gap-1 rounded-lg border p-3 text-left outline-none focus-visible:ring-2"
      >
        <span className="text-sm font-medium">{label}</span>
        <span className="text-muted-foreground text-xs leading-relaxed">
          {description}
        </span>
      </Link>
    </li>
  )
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
}

type MetricTileProps = {
  label: string
  value: number
  tone?: 'default' | 'success' | 'warning' | 'danger'
}

function MetricTile({ label, value, tone = 'default' }: MetricTileProps) {
  return (
    <article
      className={cn(
        'border-border bg-card rounded-lg border px-3 py-2.5',
        tone === 'success' && 'border-success/20',
        tone === 'warning' && 'border-warning/25',
        tone === 'danger' && 'border-destructive/20',
      )}
    >
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-foreground mt-0.5 text-xl font-semibold tabular-nums tracking-tight">
        {value}
      </p>
    </article>
  )
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}