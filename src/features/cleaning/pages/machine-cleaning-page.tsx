import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, ChevronLeft } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { ErrorState } from '@/components/common/error-state'
import { FormSelectField, FormTextareaField } from '@/components/common/form-field'
import { LoadingState } from '@/components/common/loading-state'
import { Button } from '@/components/ui/button'
import { CleaningChecklist } from '@/features/cleaning/components/cleaning-checklist'
import {
  cleaningFormSchema,
  type CleaningFormValues,
} from '@/features/cleaning/lib/cleaning-schemas'
import {
  CLEANING_TYPES,
  getCleaningTypeLabel,
} from '@/features/cleaning/lib/cleaning-types'
import {
  datetimeLocalToIso,
  toDatetimeLocalValue,
} from '@/features/cleaning/lib/datetime-local'
import {
  useCleaningChecklist,
  useCreateCleaningMutation,
} from '@/features/cleaning/hooks/use-cleaning'
import { useMachine } from '@/features/machines/hooks/use-machines'

const typeOptions = CLEANING_TYPES.map((value) => ({
  value,
  label: getCleaningTypeLabel(value),
}))

export function MachineCleaningPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const machineQuery = useMachine(id)
  const submittingRef = useRef(false)

  const form = useForm<CleaningFormValues>({
    resolver: zodResolver(cleaningFormSchema),
    defaultValues: {
      cleaningType: 'routine',
      cleanedAtLocal: toDatetimeLocalValue(new Date()),
      notes: '',
      checklist: [],
      photos: [],
    },
  })

  const cleaningType = form.watch('cleaningType')
  const modelId = machineQuery.data?.machine_models.id

  const checklistQuery = useCleaningChecklist(modelId, cleaningType)
  const createMutation = useCreateCleaningMutation(id ?? '')

  useEffect(() => {
    const items = checklistQuery.data ?? []
    form.setValue(
      'checklist',
      items.map((item) => ({
        checklistItemId: item.id,
        isCompleted: false,
        isRequired: item.is_required,
      })),
    )
  }, [checklistQuery.data, form, cleaningType])

  const checklistUi = useMemo(() => {
    const items = checklistQuery.data ?? []
    const state = form.watch('checklist')
    return items.map((item) => {
      const row = state.find((s) => s.checklistItemId === item.id)
      return {
        checklistItemId: item.id,
        taskName: item.task_name,
        isRequired: item.is_required,
        isCompleted: row?.isCompleted ?? false,
      }
    })
  }, [checklistQuery.data, form])

  function toggleChecklistItem(checklistItemId: string, completed: boolean) {
    const next = form.getValues('checklist').map((row) =>
      row.checklistItemId === checklistItemId
        ? { ...row, isCompleted: completed }
        : row,
    )
    form.setValue('checklist', next, { shouldValidate: true })
  }

  async function onSubmit(values: CleaningFormValues) {
    if (!id || submittingRef.current) {
      return
    }
    submittingRef.current = true
    try {
      const cleanedAt = datetimeLocalToIso(values.cleanedAtLocal)
      await createMutation.mutateAsync({
        machineId: id,
        cleaningType: values.cleaningType,
        cleanedAt,
        notes: values.notes,
        checklistItems: values.checklist.map((row) => ({
          checklistItemId: row.checklistItemId,
          isCompleted: row.isCompleted,
        })),
        photos: values.photos,
      })
      toast.success('Cleaning submitted', {
        description: 'The machine record and schedule were updated.',
      })
      navigate(`/machines/${id}`, {
        replace: true,
        state: { cleaningSubmitted: true },
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to submit cleaning.'
      if (message.startsWith('Cleaning was saved')) {
        toast.warning(message)
        navigate(`/machines/${id}`, { replace: true })
      } else {
        toast.error(message)
      }
    } finally {
      submittingRef.current = false
    }
  }

  if (machineQuery.isLoading) {
    return <LoadingState rows={3} />
  }

  if (machineQuery.isError || !machineQuery.data) {
    return (
      <ErrorState
        message="Machine could not be loaded."
        onRetry={() => void machineQuery.refetch()}
      />
    )
  }

  const machine = machineQuery.data
  const { errors } = form.formState

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link to={`/machines/${id}`}>
            <ChevronLeft className="size-4" />
            Back
          </Link>
        </Button>
      </div>

      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Log cleaning</h1>
        <p className="text-muted-foreground text-sm">
          {machine.name} · <span className="font-mono">{machine.machine_code}</span>
        </p>
      </header>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <Controller
          name="cleaningType"
          control={form.control}
          render={({ field }) => (
            <FormSelectField
              id="cleaningType"
              label="Cleaning type"
              required
              options={typeOptions}
              error={errors.cleaningType?.message}
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />

        <FormTextFieldDatetime
          id="cleanedAt"
          label="Cleaning date and time"
          error={errors.cleanedAtLocal?.message}
          value={form.watch('cleanedAtLocal')}
          onChange={(value) =>
            form.setValue('cleanedAtLocal', value, { shouldValidate: true })
          }
        />

        {checklistQuery.isLoading ? (
          <p className="text-muted-foreground text-sm">Loading checklist…</p>
        ) : (
          <CleaningChecklist
            items={checklistUi}
            onToggle={toggleChecklistItem}
            disabled={createMutation.isPending}
          />
        )}
        {errors.checklist?.message ? (
          <p className="text-destructive text-xs" role="alert">
            {errors.checklist.message}
          </p>
        ) : null}

        <PhotoPicker
          photos={form.watch('photos')}
          onChange={(files) => form.setValue('photos', files, { shouldValidate: true })}
          error={errors.photos?.message}
        />

        <FormTextareaField
          id="cleaningNotes"
          label="Notes (optional)"
          rows={3}
          error={errors.notes?.message}
          {...form.register('notes')}
        />

        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={createMutation.isPending || checklistQuery.isLoading}
        >
          {createMutation.isPending ? 'Submitting…' : 'Submit cleaning'}
        </Button>
      </form>
    </div>
  )
}

function FormTextFieldDatetime({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-input bg-background h-11 w-full rounded-lg border px-3 text-base"
      />
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function PhotoPicker({
  photos,
  onChange,
  error,
}: {
  photos: File[]
  onChange: (files: File[]) => void
  error?: string
}) {
  const [previewUrls, setPreviewUrls] = useState<string[]>([])

  useEffect(() => {
    const urls = photos.map((f) => URL.createObjectURL(f))
    setPreviewUrls(urls)
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [photos])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Photos (optional)</span>
        <label className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium">
          <Camera className="size-4" />
          Add
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              if (files.length === 0) return
              onChange([...photos, ...files].slice(0, 5))
              event.target.value = ''
            }}
          />
        </label>
      </div>
      {previewUrls.length > 0 ? (
        <ul className="flex gap-2 overflow-x-auto">
          {previewUrls.map((url, index) => (
            <li key={url} className="relative shrink-0">
              <img src={url} alt="" className="size-16 rounded-md object-cover" />
              <button
                type="button"
                className="bg-background/90 absolute -top-1 -right-1 rounded-full px-1.5 text-xs shadow"
                onClick={() => onChange(photos.filter((_, i) => i !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-xs">Attach up to 5 photos from the camera or gallery.</p>
      )}
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}