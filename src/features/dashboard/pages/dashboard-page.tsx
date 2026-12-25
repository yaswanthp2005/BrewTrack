import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { PageLoadingSkeleton } from '@/components/common/loading-state'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { formatRoleLabel } from '@/features/auth/lib/roles'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { AttentionSection } from '@/features/dashboard/components/attention-section'
import { DashboardAnalyticsPanel } from '@/features/dashboard/components/dashboard-analytics'
import {
  DashboardSection,
  MetricGrid,
  MetricTile,
} from '@/features/dashboard/components/dashboard-section'
import { RecentActivitySection } from '@/features/dashboard/components/recent-activity-section'
import { UpcomingCleaningSection } from '@/features/dashboard/components/upcoming-cleaning-section'
import {
  isAdminSummary,
  type DashboardSummary,
} from '@/features/dashboard/api/dashboard-api'
import {
  useDashboardSummary,
  useEmployeeIssues,
  useTechnicianWorkload,
} from '@/features/dashboard/hooks/use-dashboard'
import { ISSUE_STATUS_LABELS } from '@/features/issues/lib/issue-labels'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { cn } from '@/lib/utils'

export function DashboardPage() {
  const { profile } = useAuth()
  const { hasPermission } = usePermissions()
  const summaryQuery = useDashboardSummary()
  const canViewAnalytics = hasPermission('action:view-analytics')

  const greeting = getGreeting()
  const displayName = profile?.full_name?.trim() || profile?.email || 'there'
  const roleLabel = profile ? formatRoleLabel(profile.role) : ''

  if (summaryQuery.isLoading) {
    return <PageLoadingSkeleton />
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <ErrorState
        message="Dashboard could not be loaded. Run database/patches/dashboard-analytics.sql in Supabase."
        onRetry={() => void summaryQuery.refetch()}
      />
    )
  }

  const summary = summaryQuery.data

  return (
    <div className="space-y-5 pb-6">
      <section className="space-y-1">
        <p className="text-muted-foreground text-sm">{greeting}</p>
        <PageHeader title={displayName} description={roleLabel} className="pb-0" />
      </section>

      <SummaryMetrics summary={summary} />

      <QuickActions role={summary.role} />

      <Separator />

      {summary.role === 'admin' ? (
        <>
          <AttentionSection />
          <UpcomingCleaningSection />
          <RecentActivitySection />
          {canViewAnalytics ? <DashboardAnalyticsPanel /> : null}
        </>
      ) : null}

      {summary.role === 'cleaning_staff' ? (
        <>
          <UpcomingCleaningSection staffOnly />
          <RecentActivitySection />
        </>
      ) : null}

      {summary.role === 'technician' ? <TechnicianDashboard /> : null}

      {summary.role === 'employee' ? <EmployeeDashboard /> : null}
    </div>
  )
}

function SummaryMetrics({ summary }: { summary: DashboardSummary }) {
  if (isAdminSummary(summary)) {
    return (
      <MetricGrid>
        <MetricTile label="Total machines" value={summary.total_machines} />
        <MetricTile label="Operational" value={summary.operational} tone="success" />
        <MetricTile label="Under maintenance" value={summary.under_maintenance} tone="danger" />
        <MetricTile label="Inactive" value={summary.inactive} />
        <MetricTile label="Cleaning due today" value={summary.cleaning_due_today} tone="warning" />
        <MetricTile label="Cleaning overdue" value={summary.cleaning_overdue} tone="danger" />
        <MetricTile label="Open issues" value={summary.open_issues} />
        <MetricTile label="Pending maintenance" value={summary.pending_maintenance} />
      </MetricGrid>
    )
  }

  if (summary.role === 'cleaning_staff') {
    return (
      <MetricGrid>
        <MetricTile label="Assigned tasks" value={summary.assigned_tasks} />
        <MetricTile label="Due today" value={summary.due_today} tone="warning" />
        <MetricTile label="Overdue" value={summary.overdue} tone="danger" />
      </MetricGrid>
    )
  }

  if (summary.role === 'technician') {
    return (
      <MetricGrid>
        <MetricTile label="Assigned maintenance" value={summary.assigned_maintenance} />
        <MetricTile label="Open issues" value={summary.open_issues} />
        <MetricTile label="High priority" value={summary.high_priority} tone="warning" />
      </MetricGrid>
    )
  }

  return (
    <MetricGrid>
      <MetricTile label="Machines (active)" value={summary.total_machines} />
      <MetricTile label="Your open issues" value={summary.my_open_issues} tone="warning" />
      <MetricTile label="Issues reported" value={summary.my_issues_total} />
    </MetricGrid>
  )
}

function QuickActions({ role }: { role: DashboardSummary['role'] }) {
  const links =
    role === 'cleaning_staff'
      ? [
          { href: '/scan', label: 'Scan machine', desc: 'Log cleaning from QR' },
          { href: '/cleaning-logs', label: 'Cleaning logs', desc: 'History' },
          { href: '/machines', label: 'Machines', desc: 'Fleet list' },
        ]
      : role === 'technician'
        ? [
            { href: '/maintenance', label: 'Maintenance', desc: 'Your tasks' },
            { href: '/issues', label: 'Issues', desc: 'Assigned issues' },
            { href: '/machines', label: 'Machines', desc: 'Machine profiles' },
          ]
        : role === 'employee'
          ? [
              { href: '/machines', label: 'Machines', desc: 'Browse fleet' },
              { href: '/issues', label: 'Your issues', desc: 'Reported problems' },
            ]
          : [
              { href: '/scan', label: 'Scan', desc: 'QR workflow' },
              { href: '/machines', label: 'Machines', desc: 'Manage fleet' },
              { href: '/issues', label: 'Issues', desc: 'Open issues' },
            ]

  return (
    <DashboardSection title="Quick actions">
      <ul className="grid gap-2 sm:grid-cols-3">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              to={item.href}
              className="border-border bg-card hover:bg-muted/40 flex min-h-11 flex-col gap-0.5 rounded-lg border p-3 text-sm"
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-muted-foreground text-xs">{item.desc}</span>
            </Link>
          </li>
        ))}
      </ul>
    </DashboardSection>
  )
}

function TechnicianDashboard() {
  const query = useTechnicianWorkload()

  if (query.isLoading) return <p className="text-muted-foreground text-sm">Loading tasks…</p>
  if (query.isError) return <p className="text-destructive text-sm">Unable to load assignments.</p>

  const { maintenance, issues } = query.data!

  return (
    <div className="space-y-4">
      <DashboardSection title="Your maintenance" href="/maintenance">
        {maintenance.length === 0 ? (
          <p className="text-muted-foreground text-sm">No pending maintenance assigned.</p>
        ) : (
          <TaskList
            items={maintenance.map((t) => ({
              id: t.id,
              href: '/maintenance',
              title: t.title,
              subtitle:
                typeof t.machines === 'object' && t.machines && 'name' in t.machines
                  ? String(t.machines.name)
                  : '',
              meta: t.due_date ? formatMachineDate(t.due_date) : t.status,
            }))}
          />
        )}
      </DashboardSection>
      <DashboardSection title="Your issues" href="/issues">
        {issues.length === 0 ? (
          <p className="text-muted-foreground text-sm">No open issues assigned.</p>
        ) : (
          <TaskList
            items={issues.map((i) => ({
              id: i.id,
              href: `/issues/${i.id}`,
              title: i.title,
              subtitle:
                typeof i.machines === 'object' && i.machines && 'name' in i.machines
                  ? String(i.machines.name)
                  : '',
              meta: i.priority,
            }))}
          />
        )}
      </DashboardSection>
      <RecentActivitySection />
    </div>
  )
}

function EmployeeDashboard() {
  const issuesQuery = useEmployeeIssues()

  return (
    <div className="space-y-4">
      <DashboardSection title="Machines" href="/machines">
        <p className="text-muted-foreground text-sm">
          Browse machine profiles, codes, and locations from the machines list.
        </p>
      </DashboardSection>
      <DashboardSection title="Your reported issues" href="/issues">
        {issuesQuery.isLoading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : null}
        {(issuesQuery.data ?? []).length === 0 ? (
          <p className="text-muted-foreground text-sm">
            You have not reported any issues yet.
          </p>
        ) : (
          <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
            {(issuesQuery.data ?? []).map((issue) => (
              <li key={issue.id} className="px-3 py-2.5">
                <Link className="font-medium hover:underline" to={`/issues/${issue.id}`}>
                  {issue.title}
                </Link>
                <p className="text-muted-foreground text-xs">
                  {typeof issue.machines === 'object' &&
                  issue.machines &&
                  'name' in issue.machines
                    ? String(issue.machines.name)
                    : 'Machine'}{' '}
                  · {formatMachineDate(issue.created_at)}
                </p>
                <Badge variant="outline" className="mt-1 text-[0.65rem]">
                  {ISSUE_STATUS_LABELS[issue.status]}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
    </div>
  )
}

function TaskList({
  items,
}: {
  items: { id: string; href: string; title: string; subtitle: string; meta: string }[]
}) {
  return (
    <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0">
            <Link to={item.href} className="font-medium hover:underline">
              {item.title}
            </Link>
            {item.subtitle ? (
              <p className="text-muted-foreground truncate text-xs">{item.subtitle}</p>
            ) : null}
          </div>
          <span className={cn('text-muted-foreground shrink-0 text-xs capitalize')}>
            {item.meta.replace('_', ' ')}
          </span>
        </li>
      ))}
    </ul>
  )
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}