import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { FormSelectField, FormTextField, FormTextareaField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { Button } from '@/components/ui/button'
import {
  reportIssueFormSchema,
  type ReportIssueFormValues,
} from '@/features/issues/lib/issue-schemas'
import { ISSUE_PRIORITIES, ISSUE_PRIORITY_LABELS } from '@/features/issues/lib/issue-labels'
import {
  datetimeLocalToIso,
  toDatetimeLocalValue,
} from '@/features/cleaning/lib/datetime-local'
import { useCreateIssueMutation } from '@/features/issues/hooks/use-issues'
import { useMachine } from '@/features/machines/hooks/use-machines'

const priorityOptions = ISSUE_PRIORITIES.map((value) => ({
  value,
  label: ISSUE_PRIORITY_LABELS[value],
}))

export function ReportIssuePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const machineQuery = useMachine(id)
  const createIssue = useCreateIssueMutation(id ?? '')
  const submittingRef = useRef(false)

  const form = useForm<ReportIssueFormValues>({
    resolver: zodResolver(reportIssueFormSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      reportedAtLocal: toDatetimeLocalValue(new Date()),
      photos: [],
    },
  })

  async function onSubmit(values: ReportIssueFormValues) {
    if (!id || submittingRef.current) return
    submittingRef.current = true
    try {
      const issueId = await createIssue.mutateAsync({
        machineId: id,
        title: values.title,
        description: values.description,
        priority: values.priority,
        reportedAt: datetimeLocalToIso(values.reportedAtLocal),
        photos: values.photos,
      })
      toast.success('Issue reported')
      navigate(`/issues/${issueId}`, { replace: true })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to submit issue.'
      if (msg.startsWith('Issue saved')) toast.warning(msg)
      else toast.error(msg)
    } finally {
      submittingRef.current = false
    }
  }

  if (machineQuery.isLoading) return <LoadingState rows={2} />
  if (machineQuery.isError || !machineQuery.data) {
    return <ErrorState onRetry={() => void machineQuery.refetch()} />
  }

  const machine = machineQuery.data

  return (
    <div className="space-y-5 pb-8">
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link to={`/machines/${id}`}>
          <ChevronLeft className="size-4" />
          Back
        </Link>
      </Button>
      <header>
        <h1 className="text-xl font-semibold">Report an issue</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {machine.name} · {machine.machine_code}
        </p>
      </header>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormTextField
          id="issueTitle"
          label="Issue title"
          required
          error={form.formState.errors.title?.message}
          {...form.register('title')}
        />
        <FormTextareaField
          id="issueDescription"
          label="Description"
          rows={4}
          error={form.formState.errors.description?.message}
          {...form.register('description')}
        />
        <Controller
          name="priority"
          control={form.control}
          render={({ field }) => (
            <FormSelectField
              id="issuePriority"
              label="Priority"
              required
              options={priorityOptions}
              value={field.value}
              onChange={field.onChange}
              error={form.formState.errors.priority?.message}
            />
          )}
        />
        <DatetimeField
          value={form.watch('reportedAtLocal')}
          onChange={(v) => form.setValue('reportedAtLocal', v)}
          error={form.formState.errors.reportedAtLocal?.message}
        />
        <PhotoField
          photos={form.watch('photos')}
          onChange={(photos) => form.setValue('photos', photos)}
          error={form.formState.errors.photos?.message}
        />
        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={createIssue.isPending}
        >
          {createIssue.isPending ? 'Submitting…' : 'Submit issue'}
        </Button>
      </form>
    </div>
  )
}

function DatetimeField({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (v: string) => void
  error?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="reportedAt" className="text-sm font-medium">
        Reported date and time
      </label>
      <input
        id="reportedAt"
        type="datetime-local"
        className="border-input h-11 w-full rounded-lg border px-3 text-base"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? <p className="text-destructive text-xs">{error}</p> : null}
    </div>
  )
}

function PhotoField({
  photos,
  onChange,
  error,
}: {
  photos: File[]
  onChange: (files: File[]) => void
  error?: string
}) {
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    const next = photos.map((f) => URL.createObjectURL(f))
    setUrls(next)
    return () => next.forEach((u) => URL.revokeObjectURL(u))
  }, [photos])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Photos (optional)</span>
        <label className="text-primary flex cursor-pointer items-center gap-1 text-sm font-medium">
          <Camera className="size-4" />
          Add
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              onChange([...photos, ...files].slice(0, 5))
              e.target.value = ''
            }}
          />
        </label>
      </div>
      {urls.length > 0 ? (
        <ul className="flex gap-2">
          {urls.map((url, i) => (
            <li key={url} className="relative">
              <img src={url} alt="" className="size-16 rounded-md object-cover" />
              <button
                type="button"
                className="absolute -top-1 -right-1 rounded-full bg-white px-1 text-xs shadow"
                onClick={() => onChange(photos.filter((_, idx) => idx !== i))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="text-destructive text-xs">{error}</p> : null}
    </div>
  )
}