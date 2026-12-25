import { z } from 'zod'

import { CLEANING_TYPES } from '@/features/cleaning/lib/cleaning-types'

export const checklistItemStateSchema = z.object({
  checklistItemId: z.string().uuid(),
  isCompleted: z.boolean(),
  isRequired: z.boolean(),
})

export const cleaningFormSchema = z
  .object({
    cleaningType: z.enum(CLEANING_TYPES, {
      message: 'Select a cleaning type.',
    }),
    cleanedAtLocal: z.string().min(1, 'Select date and time.'),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
    checklist: z.array(checklistItemStateSchema),
    photos: z.array(z.instanceof(File)).max(5, 'You can attach up to 5 photos.'),
  })
  .superRefine((data, ctx) => {
    for (const item of data.checklist) {
      if (item.isRequired && !item.isCompleted) {
        ctx.addIssue({
          code: 'custom',
          message: 'Complete all required checklist items before submitting.',
          path: ['checklist'],
        })
        break
      }
    }
  })

export type CleaningFormValues = z.infer<typeof cleaningFormSchema>

export type CleaningLogsFilter = {
  search: string
  machineId: string | 'all'
  locationId: string | 'all'
  cleaningType: CleaningTypeFilter
  dateFrom: string
  dateTo: string
}

export type CleaningTypeFilter = 'all' | (typeof CLEANING_TYPES)[number]

export const CLEANING_LOGS_PAGE_SIZE = 25