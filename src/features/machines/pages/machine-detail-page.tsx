import { ArrowLeft, PenLine, Sparkles, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { LoadingState } from '@/components/common/loading-state'
import { CleaningDueBadge } from '@/features/cleaning/components/cleaning-due-badge'
import { CleaningPhotoStrip } from '@/features/cleaning/components/cleaning-photo-strip'
import { useMachineCleaningSchedules } from '@/features/cleaning/hooks/use-cleaning'
import {
  aggregateCleaningStatus,
  cleaningDueStatus,
} from '@/features/cleaning/lib/cleaning-status'
import { getCleaningTypeLabel } from '@/features/cleaning/lib/cleaning-types'
import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'
import { MachineQrPanel } from '@/features/machines/components/machine-qr-panel'
import { MachineTimeline } from '@/features/machines/components/machine-timeline'
import { ISSUE_STATUS_LABELS } from '@/features/issues/lib/issue-labels'
import {
  useMachine,
  useMachineCleaningLogs,
  useMachineIssues,
} from '@/features/machines/hooks/use-machines'
import { formatMachineDate, formatLocationLabel } from '@/features/machines/lib/machine-format'
import {
  DB_STATUS_LABELS,
  deriveMachineBadgeStatus,
} from '@/features/machines/lib/machine-status'
import { usePermissions } from '@/features/auth/hooks/use-permissions'

type DetailLocationState = {
  cleaningSubmitted?: boolean
  fromScan?: boolean
}

export function MachineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { hasPermission } = usePermissions()
  const machineQuery = useMachine(id)
  const schedulesQuery = useMachineCleaningSchedules(id)
  const cleaningQuery = useMachineCleaningLogs(id)
  const issuesQuery = useMachineIssues(id)

  const canRecordCleaning = hasPermission('action:submit-cleaning')
  const canReportIssue = hasPermission('action:report-issues')
  const canViewMaintenance = hasPermission('route:maintenance')
  const canEdit = hasPermission('route:machines-manage')

  useEffect(() => {
    const state = location.state as DetailLocationState | null
    if (state?.cleaningSubmitted) {
      toast.success('Cleaning logged', {
        description: 'Schedule and history are up to date.',
      })
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  if (machineQuery.isLoading) {
    return <LoadingState rows={4} />
  }

  if (machineQuery.isError) {
    return (
      <ErrorState
        message="This machine could not be loaded."
        onRetry={() => void machineQuery.refetch()}
      />
    )
  }

  const machine = machineQuery.data
  if (!machine) {
    return (
      <EmptyState
        title="Machine not found"
        action={
          <Button asChild>
            <Link to="/machines">Back to machines</Link>
          </Button>
        }
      />
    )
  }

  const badgeStatus = deriveMachineBadgeStatus(
    machine.status,
    machine.next_cleaning_at,
  )
  const locationLabel = formatLocationLabel(machine.locations.name, {
    city: machine.locations.city,
    state: machine.locations.state,
  })

  const overallCleaning = aggregateCleaningStatus(
    (schedulesQuery.data ?? []).map((s) => s.next_due_at),
  )
  const state = location.state as DetailLocationState | null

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
        description={`${machine.machine_code} · ${locationLabel}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={badgeStatus} />
            <CleaningDueBadge status={overallCleaning} />
          </div>
        }
      />

      {state?.fromScan && (canRecordCleaning || canReportIssue) ? (
        <div className="border-primary/30 bg-primary/5 flex flex-wrap gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm">
          <span>Machine identified.</span>
          {canRecordCleaning ? (
            <Link className="text-primary font-medium underline" to={`/machines/${id}/clean`}>
              Log cleaning
            </Link>
          ) : null}
          {canReportIssue ? (
            <Link
              className="text-primary font-medium underline"
              to={`/machines/${id}/report-issue`}
            >
              Report issue
            </Link>
          ) : null}
        </div>
      ) : null}

      <section className="flex flex-wrap gap-2">
        {canRecordCleaning ? (
          <Button size="sm" className="min-h-10" asChild>
            <Link to={`/machines/${machine.id}/clean`}>
              <Sparkles className="size-4" />
              Log cleaning
            </Link>
          </Button>
        ) : null}
        {canReportIssue ? (
          <Button size="sm" variant="outline" asChild>
            <Link to={`/machines/${machine.id}/report-issue`}>Report issue</Link>
          </Button>
        ) : null}
        {canViewMaintenance ? (
          <Button size="sm" variant="outline" asChild>
            <Link to="/maintenance">View maintenance</Link>
          </Button>
        ) : null}
        {canEdit ? (
          <Button size="sm" variant="secondary" asChild>
            <Link to={`/machines/${machine.id}/edit`}>
              <PenLine className="size-4" />
              Edit machine
            </Link>
          </Button>
        ) : null}
      </section>

      {canEdit ? <MachineQrPanel machine={machine} /> : null}

      <dl className="border-border bg-card divide-border grid gap-3 rounded-lg border p-4 text-sm">
        <DetailItem label="Machine code" value={machine.machine_code} />
        <DetailItem
          label="Brand / model"
          value={`${machine.machine_models.brand} ${machine.machine_models.model_name}`}
        />
        <DetailItem label="Serial number" value={machine.serial_number ?? '—'} />
        <DetailItem label="Location" value={locationLabel} />
        <DetailItem
          label="Installation date"
          value={formatMachineDate(machine.installation_date)}
        />
        <DetailItem label="Operational status" value={DB_STATUS_LABELS[machine.status]} />
        <DetailItem
          label="Last daily clean"
          value={formatMachineDate(machine.last_cleaned_at)}
        />
        <DetailItem
          label="Next cleaning due (summary)"
          value={formatMachineDate(machine.next_cleaning_at)}
        />
        {machine.notes ? <DetailItem label="Notes" value={machine.notes} /> : null}
      </dl>

      {schedulesQuery.data && schedulesQuery.data.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold tracking-tight">Cleaning schedule by type</h2>
          <ul className="border-border bg-card divide-border divide-y rounded-lg border text-sm">
            {schedulesQuery.data.map((row) => (
              <li
                key={row.cleaning_type}
                className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:justify-between"
              >
                <span>{getCleaningTypeLabel(row.cleaning_type as CleaningType)}</span>
                <span className="text-muted-foreground text-xs sm:text-right">
                  Last: {formatMachineDate(row.last_cleaned_at)} · Due:{' '}
                  {formatMachineDate(row.next_due_at)}{' '}
                  <CleaningDueBadge
                    status={cleaningDueStatus(row.next_due_at)}
                    className="ml-1 align-middle"
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Separator />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-tight">Activity timeline</h2>
        <MachineTimeline machineId={machine.id} />
      </section>

      <HistorySection
        title="Cleaning history"
        loading={cleaningQuery.isLoading}
        error={cleaningQuery.isError}
        empty="No cleaning records yet."
        footer={
          <Button variant="link" size="sm" className="h-auto px-0" asChild>
            <Link to="/cleaning-logs">View all cleaning logs</Link>
          </Button>
        }
      >
        {(cleaningQuery.data ?? []).map((log) => (
          <li key={log.id} className="space-y-2 px-3 py-3">
            <div className="flex justify-between gap-2">
              <span className="font-medium">
                {getCleaningTypeLabel(log.cleaning_type as CleaningType)}
              </span>
              <span className="text-muted-foreground text-xs">
                {formatMachineDate(log.cleaned_at)}
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              {log.profiles?.full_name ?? log.profiles?.email ?? 'Unknown'}
            </p>
            <CleaningPhotoStrip photos={log.attachments} />
          </li>
        ))}
      </HistorySection>

      <HistorySection
        title="Open issues"
        loading={issuesQuery.isLoading}
        error={issuesQuery.isError}
        empty="No issues reported for this machine."
        footer={
          hasPermission('route:issues') ? (
            <Button variant="link" size="sm" className="h-auto px-0" asChild>
              <Link to="/issues">View all issues</Link>
            </Button>
          ) : null
        }
        items={(issuesQuery.data ?? []).map((issue) => ({
          id: issue.id,
          primary: issue.title,
          secondary: `${ISSUE_STATUS_LABELS[issue.status]} · ${formatMachineDate(issue.created_at)}`,
          href: `/issues/${issue.id}`,
        }))}
      />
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
      <dd className="font-medium sm:text-right">{value}</dd>
    </div>
  )
}

function HistorySection({
  title,
  icon: Icon,
  loading,
  error,
  empty,
  items,
  children,
  footer,
}: {
  title: string
  icon?: LucideIcon
  loading: boolean
  error: boolean
  empty: string
  items?: { id: string; primary: string; secondary: string; href?: string }[]
  children?: ReactNode
  footer?: ReactNode
}) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        {Icon ? <Icon className="text-muted-foreground size-4" /> : null}
        {title}
      </h2>
      {loading ? <LoadingState rows={2} /> : null}
      {error ? (
        <p className="text-destructive text-sm">Unable to load this section.</p>
      ) : null}
      {!loading && !error && !children && (!items || items.length === 0) ? (
        <p className="text-muted-foreground text-sm">{empty}</p>
      ) : null}
      {items && items.length > 0 ? (
        <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              {item.href ? (
                <Link className="font-medium text-primary underline" to={item.href}>
                  {item.primary}
                </Link>
              ) : (
                <span className="font-medium">{item.primary}</span>
              )}
              <span className="text-muted-foreground text-xs">{item.secondary}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {children ? (
        <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
          {children}
        </ul>
      ) : null}
      {footer}
    </section>
  )
}