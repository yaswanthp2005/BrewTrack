import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import {
  FormSelectField,
  FormTextField,
  FormTextareaField,
} from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  reportIssueSchema,
  type ReportIssueFormValues,
} from '@/features/machines/lib/machine-schemas'
import { useReportIssueMutation } from '@/features/machines/hooks/use-machines'

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

type ReportIssueDialogProps = {
  machineId: string
  machineName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ReportIssueDialog({
  machineId,
  machineName,
  open,
  onOpenChange,
}: ReportIssueDialogProps) {
  const mutation = useReportIssueMutation(machineId)
  const form = useForm<ReportIssueFormValues>({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: { title: '', description: '', priority: 'medium' },
  })

  const {
    control,
    handleSubmit,
    reset,
    register,
    formState: { errors },
  } = form

  async function onSubmit(values: ReportIssueFormValues) {
    try {
      await mutation.mutateAsync({
        machineId,
        title: values.title,
        description: values.description,
        priority: values.priority,
      })
      toast.success('Issue reported', {
        description: 'Your report was submitted for follow-up.',
      })
      reset()
      onOpenChange(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to submit the issue.',
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report an issue</DialogTitle>
          <DialogDescription>
            Describe a problem with {machineName}. Your team can track status on
            the Issues page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormTextField
            id="issueTitle"
            label="Title"
            required
            error={errors.title?.message}
            {...register('title')}
          />
          <FormTextareaField
            id="issueDescription"
            label="Details (optional)"
            rows={3}
            error={errors.description?.message}
            {...register('description')}
          />
          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <FormSelectField
                id="issuePriority"
                label="Priority"
                required
                options={priorityOptions}
                error={errors.priority?.message}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Submitting…' : 'Submit issue'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}