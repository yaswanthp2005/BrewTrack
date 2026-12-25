import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import {
  FormSelectField,
  FormTextField,
  FormTextareaField,
} from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { generateMachineCode } from '@/features/machines/lib/machine-code'
import {
  machineFormSchema,
  type MachineFormValues,
} from '@/features/machines/lib/machine-schemas'
import {
  DB_MACHINE_STATUS_VALUES,
  DB_STATUS_LABELS,
} from '@/features/machines/lib/machine-status'
import type { MachineWithRelations } from '@/features/machines/types'
type LocationOption = { id: string; name: string }

type MachineFormProps = {
  initial?: MachineWithRelations
  locations: LocationOption[]
  submitLabel: string
  isSubmitting?: boolean
  onSubmit: (values: MachineFormValues) => Promise<void>
  onCancel?: () => void
}

const defaultValues: MachineFormValues = {
  name: '',
  machineCode: '',
  brand: '',
  model: '',
  serialNumber: '',
  locationId: '',
  installationDate: '',
  status: 'operational',
  cleaningIntervalDays: 7,
  notes: '',
}

function valuesFromMachine(machine: MachineWithRelations): MachineFormValues {
  return {
    name: machine.name,
    machineCode: machine.machine_code,
    brand: machine.machine_models.brand,
    model: machine.machine_models.model_name,
    serialNumber: machine.serial_number ?? '',
    locationId: machine.location_id,
    installationDate: machine.installation_date ?? '',
    status: machine.status,
    cleaningIntervalDays: machine.machine_models.default_cleaning_interval_days,
    notes: machine.notes ?? '',
  }
}

export function MachineForm({
  initial,
  locations,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}: MachineFormProps) {
  const form = useForm<MachineFormValues>({
    resolver: zodResolver(machineFormSchema),
    defaultValues: initial ? valuesFromMachine(initial) : defaultValues,
  })

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = form

  const locationOptions = locations.map((location) => ({
    value: location.id,
    label: location.name,
  }))

  const statusOptions = DB_MACHINE_STATUS_VALUES.map((value) => ({
    value,
    label: DB_STATUS_LABELS[value],
  }))

  return (
    <form
      onSubmit={handleSubmit(async (values) => onSubmit(values))}
      className="mx-auto max-w-lg space-y-4"
      noValidate
    >
      <FormTextField
        id="name"
        label="Machine name"
        required
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <FormTextField
          id="machineCode"
          label="Machine code"
          hint="Leave blank to auto-generate a unique code."
          error={errors.machineCode?.message}
          className="flex-1"
          {...register('machineCode')}
        />
        <Button
          type="button"
          variant="outline"
          className="h-9 shrink-0"
          onClick={() => setValue('machineCode', generateMachineCode())}
        >
          Generate
        </Button>
      </div>
      <BrandModelFields register={register} errors={errors} />
      <FormTextField
        id="serialNumber"
        label="Serial number"
        error={errors.serialNumber?.message}
        {...register('serialNumber')}
      />
      <Controller
        name="locationId"
        control={control}
        render={({ field }) => (
          <FormSelectField
            id="locationId"
            label="Location"
            required
            placeholder="Select location"
            options={locationOptions}
            error={errors.locationId?.message}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      <FormTextField
        id="installationDate"
        type="date"
        label="Installation date"
        error={errors.installationDate?.message}
        {...register('installationDate')}
      />
      <Controller
        name="status"
        control={control}
        render={({ field }) => (
          <FormSelectField
            id="status"
            label="Operational status"
            required
            options={statusOptions}
            error={errors.status?.message}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      <FormTextField
        id="cleaningIntervalDays"
        type="number"
        min={1}
        label="Cleaning interval (days)"
        required
        error={errors.cleaningIntervalDays?.message}
        {...register('cleaningIntervalDays', { valueAsNumber: true })}
      />
      <FormTextareaField
        id="notes"
        label="Notes"
        rows={4}
        error={errors.notes?.message}
        {...register('notes')}
      />
      <p className="text-muted-foreground text-xs">
        Changing location updates where the machine is tracked; cleaning and
        maintenance history stays linked to this machine record.
      </p>
      <FormActions
        submitLabel={submitLabel}
        isSubmitting={isSubmitting}
        onCancel={onCancel}
      />
    </form>
  )
}

function BrandModelFields({
  register,
  errors,
}: {
  register: ReturnType<typeof useForm<MachineFormValues>>['register']
  errors: ReturnType<typeof useForm<MachineFormValues>>['formState']['errors']
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormTextField
        id="brand"
        label="Brand"
        required
        error={errors.brand?.message}
        {...register('brand')}
      />
      <FormTextField
        id="model"
        label="Model"
        required
        error={errors.model?.message}
        {...register('model')}
      />
    </div>
  )
}

function FormActions({
  submitLabel,
  isSubmitting,
  onCancel,
}: {
  submitLabel: string
  isSubmitting?: boolean
  onCancel?: () => void
}) {
  return (
    <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
      {onCancel ? (
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      ) : null}
      <Button type="submit" className="h-10 sm:min-w-36" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : submitLabel}
      </Button>
    </div>
  )
}