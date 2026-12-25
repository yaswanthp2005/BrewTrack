import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { FormSelectField, FormTextField, FormTextareaField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { PriorityBadge } from '@/components/common/priority-badge'
import { SearchInput } from '@/components/common/search-input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LoadingState } from '@/components/common/loading-state'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  useCompleteMaintenanceMutation,
  useCreateMaintenanceTaskMutation,
  useMaintenanceTasksInfinite,
  useUpdateMaintenanceTaskMutation,
} from '@/features/maintenance/hooks/use-maintenance'
import {
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_STATUSES,
  TASK_PRIORITIES,
} from '@/features/maintenance/lib/maintenance-labels'
import type { MaintenanceListFilters } from '@/features/maintenance/lib/maintenance-schemas'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { useTechnicians } from '@/features/issues/hooks/use-issues'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { datetimeLocalToIso, toDatetimeLocalValue } from '@/features/cleaning/lib/datetime-local'

export function MaintenancePage() {
  const { hasPermission } = usePermissions()
  const isAdmin = hasPermission('route:machines-manage')

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [machineId, setMachineId] = useState('all')
  const [assignedTo, setAssignedTo] = useState('all')
  const [status, setStatus] = useState<MaintenanceListFilters['status']>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [completeTaskId, setCompleteTaskId] = useState<string | null>(null)
  const [completeMachineId, setCompleteMachineId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      search: deferredSearch,
      machineId,
      assignedTo,
      status,
    }),
    [deferredSearch, machineId, assignedTo, status],
  )

  const tasksQuery = useMaintenanceTasksInfinite(filters)
  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })
  const techQuery = useTechnicians()

  const tasks = useMemo(
    () => tasksQuery.data?.pages.flatMap((p) => p.tasks) ?? [],
    [tasksQuery.data],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="Maintenance"
        description="Scheduled service and completed work."
        actions={
          isAdmin ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              New task
            </Button>
          ) : undefined
        }
      />

      <SearchInput
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder="Search tasks"
        aria-label="Search maintenance"
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <FormSelectField
          id="mt-machine"
          label="Machine"
          value={machineId}
          onChange={(e) => setMachineId(e.target.value)}
          options={[
            { value: 'all', label: 'All' },
            ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
              value: m.id,
              label: m.name,
            })),
          ]}
        />
        <FormSelectField
          id="mt-assignee"
          label="Technician"
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          options={[
            { value: 'all', label: 'All' },
            ...(techQuery.data ?? []).map((t) => ({
              value: t.id,
              label: t.full_name ?? t.email,
            })),
          ]}
        />
        <FormSelectField
          id="mt-status"
          label="Status"
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as MaintenanceListFilters['status'])
          }
          options={[
            { value: 'all', label: 'All' },
            ...MAINTENANCE_STATUSES.map((s) => ({
              value: s,
              label: MAINTENANCE_STATUS_LABELS[s],
            })),
          ]}
        />
      </div>

      {tasksQuery.isLoading ? <LoadingState rows={4} /> : null}
      {tasksQuery.isError ? <ErrorState onRetry={() => void tasksQuery.refetch()} /> : null}
      {!tasksQuery.isLoading && tasks.length === 0 ? (
        <EmptyState title="No maintenance tasks" />
      ) : null}

      <ul className="space-y-3">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            canManage={isAdmin}
            canWork={
              hasPermission('action:update-assigned-maintenance') ||
              hasPermission('route:machines-manage')
            }
            onComplete={() => {
              setCompleteTaskId(task.id)
              setCompleteMachineId(task.machine_id)
            }}
          />
        ))}
      </ul>

      {tasksQuery.hasNextPage ? (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => void tasksQuery.fetchNextPage()}
        >
          Load more
        </Button>
      ) : null}

      <CreateTaskDialog open={createOpen} onOpenChange={setCreateOpen} />
      {completeTaskId && completeMachineId ? (
        <CompleteTaskDialog
          taskId={completeTaskId}
          machineId={completeMachineId}
          open
          onClose={() => {
            setCompleteTaskId(null)
            setCompleteMachineId(null)
          }}
        />
      ) : null}
    </div>
  )
}

function TaskCard({
  task,
  canManage,
  canWork,
  onComplete,
}: {
  task: import('@/features/maintenance/api/maintenance-api').MaintenanceTaskRow
  canManage: boolean
  canWork: boolean
  onComplete: () => void
}) {
  const update = useUpdateMaintenanceTaskMutation(task.id, task.machine_id)

  return (
    <li className="border-border bg-card rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{task.title}</p>
          <p className="text-muted-foreground text-xs">
            <Link className="text-primary underline" to={`/machines/${task.machine_id}`}>
              {task.machines.name}
            </Link>
            {task.due_date ? ` · Due ${formatMachineDate(task.due_date)}` : null}
          </p>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge variant="outline">{MAINTENANCE_STATUS_LABELS[task.status]}</Badge>
        {task.assignee ? (
          <span className="text-muted-foreground text-xs">
            {task.assignee.full_name ?? task.assignee.email}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {canWork && task.status !== 'completed' ? (
          <Button size="sm" onClick={onComplete}>
            Complete service
          </Button>
        ) : null}
        {canManage ? (
          <FormSelectField
            id={`st-${task.id}`}
            label="Update status"
            className="min-w-40 flex-1"
            value={task.status}
            onChange={(e) =>
              void update
                .mutateAsync({
                  status: e.target.value as (typeof MAINTENANCE_STATUSES)[number],
                })
                .catch((err) => toast.error(err.message))
            }
            options={MAINTENANCE_STATUSES.map((s) => ({
              value: s,
              label: MAINTENANCE_STATUS_LABELS[s],
            }))}
          />
        ) : null}
      </div>
    </li>
  )
}

function CreateTaskDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const create = useCreateMaintenanceTaskMutation()
  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })
  const techQuery = useTechnicians()
  const [machineId, setMachineId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<(typeof TASK_PRIORITIES)[number]>('medium')

  async function submit() {
    try {
      await create.mutateAsync({
        machineId,
        title,
        description,
        assignedTo: assignedTo || undefined,
        dueDate,
        priority,
      })
      toast.success('Task created')
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to create task.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New maintenance task</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <FormSelectField
            id="new-mt-machine"
            label="Machine"
            required
            value={machineId}
            onChange={(e) => setMachineId(e.target.value)}
            options={[
              { value: '', label: 'Select machine' },
              ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
                value: m.id,
                label: m.name,
              })),
            ]}
          />
          <FormTextField id="new-mt-title" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <FormTextareaField
            id="new-mt-desc"
            label="Description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FormSelectField
            id="new-mt-tech"
            label="Assign to"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            options={[
              { value: '', label: 'Unassigned' },
              ...(techQuery.data ?? []).map((t) => ({
                value: t.id,
                label: t.full_name ?? t.email,
              })),
            ]}
          />
          <FormTextField
            id="new-mt-due"
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <FormSelectField
            id="new-mt-priority"
            label="Priority"
            value={priority}
            onChange={(e) =>
              setPriority(e.target.value as (typeof TASK_PRIORITIES)[number])
            }
            options={TASK_PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <Button className="w-full" onClick={() => void submit()} disabled={create.isPending}>
            Create task
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CompleteTaskDialog({
  taskId,
  machineId,
  open,
  onClose,
}: {
  taskId: string
  machineId: string
  open: boolean
  onClose: () => void
}) {
  const complete = useCompleteMaintenanceMutation(taskId, machineId)
  const [serviceType, setServiceType] = useState('')
  const [description, setDescription] = useState('')
  const [parts, setParts] = useState('')
  const [provider, setProvider] = useState('')
  const [cost, setCost] = useState('')
  const [servicedAt, setServicedAt] = useState(toDatetimeLocalValue(new Date()))

  async function submit() {
    try {
      await complete.mutateAsync({
        taskId,
        machineId,
        serviceType,
        description,
        partsReplaced: parts,
        serviceProvider: provider,
        cost: cost ? Number(cost) : undefined,
        servicedAt: datetimeLocalToIso(servicedAt),
      })
      toast.success('Maintenance recorded')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to complete.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record completed service</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <FormTextField
            id="svc-type"
            label="Service type"
            required
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
          />
          <FormTextareaField
            id="svc-desc"
            label="Description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FormTextField
            id="svc-parts"
            label="Parts replaced"
            value={parts}
            onChange={(e) => setParts(e.target.value)}
          />
          <FormTextField
            id="svc-provider"
            label="Service provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <FormTextField
            id="svc-cost"
            label="Cost"
            type="number"
            min={0}
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
          <FormTextField
            id="svc-at"
            label="Serviced at"
            type="datetime-local"
            value={servicedAt}
            onChange={(e) => setServicedAt(e.target.value)}
          />
          <Button className="w-full" onClick={() => void submit()} disabled={complete.isPending}>
            Save record
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}