import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { FormSelectField, FormTextareaField } from '@/components/common/form-field'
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
  recordCleaningSchema,
  type RecordCleaningFormValues,
} from '@/features/machines/lib/machine-schemas'
import { useRecordCleaningMutation } from '@/features/machines/hooks/use-machines'

const cleaningTypeOptions = [
  { value: 'routine', label: 'Routine' },
  { value: 'deep', label: 'Deep clean' },
  { value: 'descale', label: 'Descale' },
  { value: 'sanitation', label: 'Sanitation' },
  { value: 'other', label: 'Other' },
]

type RecordCleaningDialogProps = {
  machineId: string
  machineName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RecordCleaningDialog({
  machineId,
  machineName,
  open,
  onOpenChange,
}: RecordCleaningDialogProps) {
  const mutation = useRecordCleaningMutation(machineId)
  const form = useForm<RecordCleaningFormValues>({
    resolver: zodResolver(recordCleaningSchema),
    defaultValues: { cleaningType: 'routine', notes: '' },
  })

  const {
    control,
    handleSubmit,
    reset,
    register,
    formState: { errors },
  } = form

  async function onSubmit(values: RecordCleaningFormValues) {
    try {
      await mutation.mutateAsync({
        machineId,
        cleaningType: values.cleaningType,
        notes: values.notes,
      })
      toast.success('Cleaning recorded', {
        description: `${machineName} was marked as cleaned.`,
      })
      reset()
      onOpenChange(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to record cleaning.',
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record cleaning</DialogTitle>
          <DialogDescription>
            Log completed cleaning for {machineName}. Cleaning dates update
            automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Controller
            name="cleaningType"
            control={control}
            render={({ field }) => (
              <FormSelectField
                id="cleaningType"
                label="Cleaning type"
                required
                options={cleaningTypeOptions}
                error={errors.cleaningType?.message}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <FormTextareaField
            id="cleaningNotes"
            label="Notes (optional)"
            rows={3}
            error={errors.notes?.message}
            {...register('notes')}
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
              {mutation.isPending ? 'Saving…' : 'Save cleaning'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}