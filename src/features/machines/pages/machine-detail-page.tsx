import { ArrowLeft, PenLine, Sparkles, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { LoadingState } from '@/components/common/loading-state'
import { MachineQrPanel } from '@/features/machines/components/machine-qr-panel'
import { RecordCleaningDialog } from '@/features/machines/components/record-cleaning-dialog'
import { ReportIssueDialog } from '@/features/machines/components/report-issue-dialog'
import {
  useMachine,
  useMachineCleaningLogs,
  useMachineIssues,
  useMachineMaintenance,
} from '@/features/machines/hooks/use-machines'
import { formatMachineDate, formatLocationLabel } from '@/features/machines/lib/machine-format'
import {
  DB_STATUS_LABELS,
  deriveMachineBadgeStatus,
} from '@/features/machines/lib/machine-status'
import { usePermissions } from '@/features/auth/hooks/use-permissions'

export function MachineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = usePermissions()
  const [cleaningOpen, setCleaningOpen] = useState(false)
  const [issueOpen, setIssueOpen] = useState(false)

  const machineQuery = useMachine(id)
  const cleaningQuery = useMachineCleaningLogs(id)
  const maintenanceQuery = useMachineMaintenance(id)
  const issuesQuery = useMachineIssues(id)

  const canRecordCleaning = hasPermission('action:submit-cleaning')
  const canReportIssue = hasPermission('action:report-issues')
  const canViewMaintenance = hasPermission('route:maintenance')
  const canEdit = hasPermission('route:machines-manage')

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
        actions={<StatusBadge status={badgeStatus} />}
      />

      <section className="flex flex-wrap gap-2">
        {canRecordCleaning ? (
          <Button size="sm" onClick={() => setCleaningOpen(true)}>
            <Sparkles className="size-4" />
            Record cleaning
          </Button>
        ) : null}
        {canReportIssue ? (
          <Button size="sm" variant="outline" onClick={() => setIssueOpen(true)}>
            Report issue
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
        <DetailItem
          label="Serial number"
          value={machine.serial_number ?? '—'}
        />
        <DetailItem label="Location" value={locationLabel} />
        <DetailItem
          label="Installation date"
          value={formatMachineDate(machine.installation_date)}
        />
        <DetailItem
          label="Operational status"
          value={DB_STATUS_LABELS[machine.status]}
        />
        <DetailItem
          label="Cleaning interval"
          value={`${machine.machine_models.default_cleaning_interval_days} days`}
        />
        <DetailItem
          label="Last cleaned"
          value={formatMachineDate(machine.last_cleaned_at)}
        />
        <DetailItem
          label="Next cleaning due"
          value={formatMachineDate(machine.next_cleaning_at)}
        />
        {machine.notes ? (
          <DetailItem label="Notes" value={machine.notes} />
        ) : null}
      </dl>

      <Separator />

      <HistorySection
        title="Cleaning history"
        loading={cleaningQuery.isLoading}
        error={cleaningQuery.isError}
        empty="No cleaning records yet."
        items={(cleaningQuery.data ?? []).map((log) => ({
          id: log.id,
          primary: `${log.cleaning_type.replace('_', ' ')} cleaning`,
          secondary: formatMachineDate(log.cleaned_at),
        }))}
      />

      <HistorySection
        title="Maintenance history"
        icon={Wrench}
        loading={maintenanceQuery.isLoading}
        error={maintenanceQuery.isError}
        empty="No maintenance records yet."
        items={(maintenanceQuery.data ?? []).map((record) => ({
          id: record.id,
          primary: record.service_type,
          secondary: formatMachineDate(record.serviced_at),
        }))}
      />

      <HistorySection
        title="Reported issues"
        loading={issuesQuery.isLoading}
        error={issuesQuery.isError}
        empty="No issues reported for this machine."
        items={(issuesQuery.data ?? []).map((issue) => ({
          id: issue.id,
          primary: issue.title,
          secondary: `${issue.status.replace('_', ' ')} · ${formatMachineDate(issue.created_at)}`,
        }))}
      />

      <RecordCleaningDialog
        machineId={machine.id}
        machineName={machine.name}
        open={cleaningOpen}
        onOpenChange={setCleaningOpen}
      />
      <ReportIssueDialog
        machineId={machine.id}
        machineName={machine.name}
        open={issueOpen}
        onOpenChange={setIssueOpen}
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
}: {
  title: string
  icon?: typeof Wrench
  loading: boolean
  error: boolean
  empty: string
  items: { id: string; primary: string; secondary: string }[]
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
      {!loading && !error && items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{empty}</p>
      ) : null}
      {!loading && items.length > 0 ? (
        <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-0.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-medium">{item.primary}</span>
              <span className="text-muted-foreground text-xs">{item.secondary}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}