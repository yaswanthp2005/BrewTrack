import { ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { PriorityBadge } from '@/components/common/priority-badge'
import { ErrorState } from '@/components/common/error-state'
import { FormSelectField } from '@/components/common/form-field'
import { LoadingState } from '@/components/common/loading-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  useIssue,
  useSetMachineStatusMutation,
  useTechnicians,
  useUpdateIssueMutation,
} from '@/features/issues/hooks/use-issues'
import { getIssuePhotoSignedUrl } from '@/features/issues/api/issues-api'
import {
  ISSUE_STATUSES,
  ISSUE_STATUS_LABELS,
} from '@/features/issues/lib/issue-labels'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { usePermissions } from '@/features/auth/hooks/use-permissions'

export function IssueDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = usePermissions()
  const isAdmin = hasPermission('route:machines-manage')
  const issueQuery = useIssue(id)
  const techQuery = useTechnicians()

  const issue = issueQuery.data
  const updateIssue = useUpdateIssueMutation(id ?? '', issue?.machine_id ?? '')
  const setMachineStatus = useSetMachineStatusMutation(issue?.machine_id ?? '')

  if (issueQuery.isLoading) return <LoadingState rows={3} />
  if (issueQuery.isError || !issue) {
    return <ErrorState onRetry={() => void issueQuery.refetch()} />
  }

  const reporter =
    issue.reporter?.full_name?.trim() || issue.reporter?.email || 'Unknown'

  return (
    <div className="space-y-5 pb-8">
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link to="/issues">
          <ChevronLeft className="size-4" />
          Issues
        </Link>
      </Button>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">{issue.title}</h1>
          <PriorityBadge priority={issue.priority} />
          <Badge variant="outline">{ISSUE_STATUS_LABELS[issue.status]}</Badge>
        </div>
        <p className="text-muted-foreground text-sm">
          <Link className="text-primary underline" to={`/machines/${issue.machine_id}`}>
            {issue.machines.name}
          </Link>{' '}
          · {issue.machines.locations?.name ?? '—'}
        </p>
        <p className="text-muted-foreground text-xs">
          Reported by {reporter} ·{' '}
          {formatMachineDate(issue.reported_at ?? issue.created_at)}
        </p>
        {issue.description ? (
          <p className="text-sm leading-relaxed">{issue.description}</p>
        ) : null}
      </header>

      {issue.attachments?.length ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Photos</h2>
          <ul className="flex gap-2 overflow-x-auto">
            {issue.attachments.map((a) => (
              <li key={a.id}>
                <IssuePhotoThumb path={a.file_path} name={a.file_name} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {(isAdmin || hasPermission('action:resolve-assigned-issues')) && (
        <section className="border-border bg-card space-y-3 rounded-lg border p-4">
          <h2 className="text-sm font-semibold">Manage issue</h2>
          {isAdmin ? (
            <FormSelectField
              id="assignee"
              label="Assign technician"
              value={issue.assigned_to ?? ''}
              onChange={(e) =>
                void updateIssue
                  .mutateAsync({
                    assignedTo: e.target.value || null,
                    status: e.target.value ? 'acknowledged' : issue.status,
                  })
                  .then(() => toast.success('Assignment updated'))
                  .catch((err) => toast.error(err.message))
              }
              options={[
                { value: '', label: 'Unassigned' },
                ...(techQuery.data ?? []).map((t) => ({
                  value: t.id,
                  label: t.full_name ?? t.email,
                })),
              ]}
            />
          ) : null}
          <FormSelectField
            id="status"
            label="Status"
            value={issue.status}
            onChange={(e) =>
              void updateIssue
                .mutateAsync({
                  status: e.target.value as (typeof ISSUE_STATUSES)[number],
                })
                .then(() => toast.success('Status updated'))
                .catch((err) => toast.error(err.message))
            }
            options={ISSUE_STATUSES.map((s) => ({
              value: s,
              label: ISSUE_STATUS_LABELS[s],
            }))}
          />
          {(isAdmin || hasPermission('action:update-assigned-maintenance')) && (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  void setMachineStatus
                    .mutateAsync({
                      machineId: issue.machine_id,
                      status: 'under_maintenance',
                      note: `Issue: ${issue.title}`,
                      issueId: issue.id,
                    })
                    .then(() => toast.success('Machine marked under maintenance'))
                    .catch((e) => toast.error(e.message))
                }
              >
                Mark machine unavailable
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void setMachineStatus
                    .mutateAsync({
                      machineId: issue.machine_id,
                      status: 'operational',
                      note: 'Returned to service after review',
                      issueId: issue.id,
                    })
                    .then(() => toast.success('Machine marked operational'))
                    .catch((e) => toast.error(e.message))
                }
              >
                Mark operational
              </Button>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Activity</h2>
        <ul className="border-border bg-card divide-border divide-y rounded-lg border text-sm">
          {(issue.issue_activities ?? []).map((a) => (
            <li key={a.id} className="px-3 py-2.5">
              <p className="font-medium">{a.message ?? a.activity_type}</p>
              <p className="text-muted-foreground text-xs">
                {formatMachineDate(a.created_at)}
              </p>
            </li>
          ))}
          {(issue.issue_activities ?? []).length === 0 ? (
            <li className="text-muted-foreground px-3 py-4 text-xs">
              Activity will appear here as the issue is updated.
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  )
}

function IssuePhotoThumb({ path, name }: { path: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    void getIssuePhotoSignedUrl(path)
      .then((signed) => {
        if (!cancelled) setUrl(signed)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [path])

  if (!url) return <div className="bg-muted size-20 animate-pulse rounded-md" />
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt={name} className="size-20 rounded-md object-cover" />
    </a>
  )
}