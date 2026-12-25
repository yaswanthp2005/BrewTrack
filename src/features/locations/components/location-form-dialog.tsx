import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { FormTextField } from '@/components/common/form-field'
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
  locationFormSchema,
  type LocationFormValues,
} from '@/features/locations/lib/location-schemas'
import type { Location } from '@/features/locations/api/locations-api'

type LocationFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: Location | null
  isSubmitting?: boolean
  onSubmit: (values: LocationFormValues) => Promise<void>
}

const emptyValues: LocationFormValues = {
  name: '',
  address: '',
  city: '',
  state: '',
  country: '',
}

export function LocationFormDialog({
  open,
  onOpenChange,
  initial,
  isSubmitting,
  onSubmit,
}: LocationFormDialogProps) {
  const form = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: emptyValues,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = form

  useEffect(() => {
    if (open) {
      reset(
        initial
          ? {
              name: initial.name,
              address: initial.address ?? '',
              city: initial.city ?? '',
              state: initial.state ?? '',
              country: initial.country ?? '',
            }
          : emptyValues,
      )
    }
  }, [open, initial, reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit location' : 'Add location'}</DialogTitle>
          <DialogDescription>
            Sites and buildings where machines are installed. Machines can be
            moved between active locations without losing history.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit(async (values) => {
            try {
              await onSubmit(values)
              onOpenChange(false)
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : 'Unable to save location.',
              )
            }
          })}
          className="space-y-3"
        >
          <FormTextField
            id="locationName"
            label="Name"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <FormTextField
            id="locationAddress"
            label="Address"
            error={errors.address?.message}
            {...register('address')}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <FormTextField
              id="locationCity"
              label="City"
              error={errors.city?.message}
              {...register('city')}
            />
            <FormTextField
              id="locationState"
              label="State / region"
              error={errors.state?.message}
              {...register('state')}
            />
          </div>
          <FormTextField
            id="locationCountry"
            label="Country"
            error={errors.country?.message}
            {...register('country')}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : initial ? 'Save changes' : 'Add location'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}