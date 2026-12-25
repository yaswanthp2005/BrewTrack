import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { FormSelectField, FormTextField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { LoadingState } from '@/components/common/loading-state'
import { ErrorState } from '@/components/common/error-state'
import { Button } from '@/components/ui/button'
import {
  fetchCleaningStaffProfiles,
  fetchMachineCleaningSchedules,
  fetchModelCleaningDefaults,
  saveMachineCleaningScheduleAdmin,
  saveModelCleaningDefault,
} from '@/features/cleaning/api/cleaning-api'
import {
  CLEANING_INTERVAL_PRESETS,
  INTERVAL_PRESET_LABELS,
  presetToDefaultDays,
  type CleaningIntervalPreset,
} from '@/features/cleaning/lib/interval-presets'
import {
  CLEANING_TYPES,
  getCleaningTypeLabel,
  type CleaningType,
} from '@/features/cleaning/lib/cleaning-types'
import { fetchMachineModels } from '@/features/machines/api/machine-models-api'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'
import { useQuery, useQueryClient } from '@tanstack/react-query'

export function CleaningSchedulesPage() {
  const [tab, setTab] = useState<'model' | 'machine'>('model')
  const [modelId, setModelId] = useState('')
  const [machineId, setMachineId] = useState('')

  const modelsQuery = useQuery({
    queryKey: ['machine-models-list'],
    queryFn: fetchMachineModels,
  })

  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })

  const staffQuery = useQuery({
    queryKey: ['cleaning-staff'],
    queryFn: fetchCleaningStaffProfiles,
  })

  const modelOptions = useMemo(
    () => [
      { value: '', label: 'Select model' },
      ...(modelsQuery.data ?? []).map((m) => ({
        value: m.id,
        label: `${m.brand} ${m.model_name}`,
      })),
    ],
    [modelsQuery.data],
  )

  const machineOptions = useMemo(
    () => [
      { value: '', label: 'Select machine' },
      ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
        value: m.id,
        label: `${m.name} (${m.machine_code})`,
      })),
    ],
    [machinesQuery.data],
  )

  if (modelsQuery.isLoading) return <LoadingState rows={3} />
  if (modelsQuery.isError) return <ErrorState onRetry={() => void modelsQuery.refetch()} />

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Cleaning schedules"
        description="Default frequencies per model and overrides per machine."
      />

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === 'model' ? 'default' : 'outline'}
          onClick={() => setTab('model')}
        >
          Model defaults
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === 'machine' ? 'default' : 'outline'}
          onClick={() => setTab('machine')}
        >
          Machine overrides
        </Button>
      </div>

      {tab === 'model' ? (
        <>
          <FormSelectField
            id="sched-model"
            label="Machine model"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            options={modelOptions}
          />
          {modelId ? (
            <ModelDefaultsEditor modelId={modelId} />
          ) : (
            <p className="text-muted-foreground text-sm">Choose a model to edit defaults.</p>
          )}
        </>
      ) : (
        <>
          <FormSelectField
            id="sched-machine"
            label="Machine"
            value={machineId}
            onChange={(e) => setMachineId(e.target.value)}
            options={machineOptions}
          />
          {machineId ? (
            <MachineScheduleEditor
              machineId={machineId}
              staff={staffQuery.data ?? []}
            />
          ) : (
            <p className="text-muted-foreground text-sm">Choose a machine to edit schedules.</p>
          )}
        </>
      )}
    </div>
  )
}

function ModelDefaultsEditor({ modelId }: { modelId: string }) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['model-cleaning-defaults', modelId],
    queryFn: () => fetchModelCleaningDefaults(modelId),
  })

  if (query.isLoading) return <LoadingState rows={2} />
  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />

  const byType = new Map((query.data ?? []).map((r) => [r.cleaning_type, r]))

  return (
    <ul className="space-y-4">
      {CLEANING_TYPES.map((cleaningType) => (
        <ScheduleTypeForm
          key={cleaningType}
          cleaningType={cleaningType}
          initial={byType.get(cleaningType)}
          onSave={async (values) => {
            await saveModelCleaningDefault({
              modelId,
              cleaningType,
              ...values,
            })
            toast.success('Saved')
            void queryClient.invalidateQueries({
              queryKey: ['model-cleaning-defaults', modelId],
            })
          }}
        />
      ))}
    </ul>
  )
}

function MachineScheduleEditor({
  machineId,
  staff,
}: {
  machineId: string
  staff: { id: string; full_name: string | null; email: string }[]
}) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['machine-cleaning-schedules', machineId],
    queryFn: () => fetchMachineCleaningSchedules(machineId),
  })

  if (query.isLoading) return <LoadingState rows={2} />
  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />

  const byType = new Map((query.data ?? []).map((r) => [r.cleaning_type, r]))
  const staffOptions = [
    { value: '', label: 'Any cleaning staff' },
    ...staff.map((s) => ({ value: s.id, label: s.full_name ?? s.email })),
  ]

  return (
    <ul className="space-y-4">
      {CLEANING_TYPES.map((cleaningType) => {
        const row = byType.get(cleaningType)
        return (
          <MachineTypeForm
            key={cleaningType}
            cleaningType={cleaningType}
            initial={row}
            staffOptions={staffOptions}
            onSave={async (values) => {
              await saveMachineCleaningScheduleAdmin({
                machineId,
                cleaningType,
                ...values,
              })
              toast.success('Saved')
              void queryClient.invalidateQueries({
                queryKey: ['machine-cleaning-schedules', machineId],
              })
            }}
          />
        )
      })}
    </ul>
  )
}

type ModelSaveValues = {
  preset: CleaningIntervalPreset
  intervalDays?: number
  reminderDaysBefore: number
  isEnabled: boolean
}

type MachineSaveValues = {
  preset: CleaningIntervalPreset
  intervalDays?: number
  reminderDaysBefore: number
  nextDueAt?: string | null
  assignedStaffId?: string | null
}

function ScheduleTypeForm({
  cleaningType,
  initial,
  onSave,
}: {
  cleaningType: CleaningType
  initial?: {
    interval_preset: string
    interval_days: number
    reminder_days_before: number
    is_enabled: boolean
  }
  onSave: (v: ModelSaveValues) => Promise<void>
}) {
  const [preset, setPreset] = useState<CleaningIntervalPreset>(
    (initial?.interval_preset as CleaningIntervalPreset) ?? 'weekly',
  )
  const [days, setDays] = useState(String(initial?.interval_days ?? presetToDefaultDays(preset)))
  const [reminder, setReminder] = useState(String(initial?.reminder_days_before ?? 1))
  const [enabled, setEnabled] = useState(initial?.is_enabled ?? true)
  const [saving, setSaving] = useState(false)

  return (
    <li className="border-border bg-card space-y-3 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">{getCleaningTypeLabel(cleaningType)}</h3>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Enabled for this model
      </label>
      <PresetFields
        preset={preset}
        onPresetChange={(p) => {
          setPreset(p)
          if (p !== 'custom') setDays(String(presetToDefaultDays(p)))
        }}
        days={days}
        onDaysChange={setDays}
        reminder={reminder}
        onReminderChange={setReminder}
      />
      <Button
        size="sm"
        disabled={saving}
        onClick={() => {
          setSaving(true)
          void onSave({
            preset,
            intervalDays: preset === 'custom' ? Number(days) : undefined,
            reminderDaysBefore: Number(reminder),
            isEnabled: enabled ?? true,
          }).finally(() => setSaving(false))
        }}
      >
        Save
      </Button>
    </li>
  )
}

function MachineTypeForm({
  cleaningType,
  initial,
  staffOptions,
  onSave,
}: {
  cleaningType: CleaningType
  initial?: {
    interval_preset?: string
    interval_days: number
    reminder_days_before?: number
    next_due_at: string | null
    assigned_staff_id?: string | null
  }
  staffOptions: { value: string; label: string }[]
  onSave: (v: MachineSaveValues) => Promise<void>
}) {
  const [preset, setPreset] = useState<CleaningIntervalPreset>(
    (initial?.interval_preset as CleaningIntervalPreset) ?? 'weekly',
  )
  const [days, setDays] = useState(String(initial?.interval_days ?? 7))
  const [reminder, setReminder] = useState(String(initial?.reminder_days_before ?? 1))
  const [nextDue, setNextDue] = useState(
    initial?.next_due_at ? initial.next_due_at.slice(0, 10) : '',
  )
  const [assignee, setAssignee] = useState(initial?.assigned_staff_id ?? '')
  const [saving, setSaving] = useState(false)

  return (
    <li className="border-border bg-card space-y-3 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">{getCleaningTypeLabel(cleaningType)}</h3>
      <PresetFields
        preset={preset}
        onPresetChange={(p) => {
          setPreset(p)
          if (p !== 'custom') setDays(String(presetToDefaultDays(p)))
        }}
        days={days}
        onDaysChange={setDays}
        reminder={reminder}
        onReminderChange={setReminder}
      />
      <FormTextField
        id={`due-${cleaningType}`}
        label="Next due date"
        type="date"
        value={nextDue}
        onChange={(e) => setNextDue(e.target.value)}
      />
      <FormSelectField
        id={`staff-${cleaningType}`}
        label="Responsible staff"
        value={assignee}
        onChange={(e) => setAssignee(e.target.value)}
        options={staffOptions}
      />
      <Button
        size="sm"
        disabled={saving}
        onClick={() => {
          setSaving(true)
          void onSave({
            preset,
            intervalDays: preset === 'custom' ? Number(days) : undefined,
            reminderDaysBefore: Number(reminder),
            nextDueAt: nextDue ? `${nextDue}T12:00:00.000Z` : null,
            assignedStaffId: assignee || null,
          }).finally(() => setSaving(false))
        }}
      >
        Save override
      </Button>
    </li>
  )
}

function PresetFields({
  preset,
  onPresetChange,
  days,
  onDaysChange,
  reminder,
  onReminderChange,
}: {
  preset: CleaningIntervalPreset
  onPresetChange: (p: CleaningIntervalPreset) => void
  days: string
  onDaysChange: (v: string) => void
  reminder: string
  onReminderChange: (v: string) => void
}) {
  return (
  <div className="grid gap-3 sm:grid-cols-2">
      <FormSelectField
        id="preset"
        label="Frequency"
        value={preset}
        onChange={(e) => onPresetChange(e.target.value as CleaningIntervalPreset)}
        options={CLEANING_INTERVAL_PRESETS.map((p) => ({
          value: p,
          label: INTERVAL_PRESET_LABELS[p],
        }))}
      />
      {preset === 'custom' ? (
        <FormTextField
          id="custom-days"
          label="Interval (days)"
          type="number"
          min={1}
          value={days}
          onChange={(e) => onDaysChange(e.target.value)}
        />
      ) : null}
      <FormTextField
        id="reminder"
        label="Remind days before due"
        type="number"
        min={0}
        value={reminder}
        onChange={(e) => onReminderChange(e.target.value)}
      />
    </div>
  )
}