import { z } from 'zod'

import { MAINTENANCE_STATUSES, TASK_PRIORITIES } from '@/features/maintenance/lib/maintenance-labels'

export const maintenanceTaskSchema = z.object({
  machineId: z.string().uuid('Select a machine.'),
  title: z.string().trim().min(3, 'Enter a title.').max(120),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  assignedTo: z.string().uuid().optional().or(z.literal('')),
  dueDate: z.string().optional().or(z.literal('')),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(MAINTENANCE_STATUSES).optional(),
})

export type MaintenanceTaskFormValues = z.infer<typeof maintenanceTaskSchema>

export const completeMaintenanceSchema = z.object({
  serviceType: z.string().trim().min(2, 'Enter a service type.').max(120),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  partsReplaced: z.string().trim().max(1000).optional().or(z.literal('')),
  serviceProvider: z.string().trim().max(200).optional().or(z.literal('')),
  cost: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => {
      if (v === '' || v === undefined) return undefined
      const n = typeof v === 'number' ? v : Number(v)
      return Number.isNaN(n) ? undefined : n
    })
    .pipe(z.number().min(0).optional()),
  servicedAtLocal: z.string().min(1),
  photos: z.array(z.instanceof(File)).max(5),
})

export type CompleteMaintenanceFormValues = z.infer<typeof completeMaintenanceSchema>

export type MaintenanceListFilters = {
  search: string
  machineId: string | 'all'
  assignedTo: string | 'all'
  status: 'all' | (typeof MAINTENANCE_STATUSES)[number]
}

export const MAINTENANCE_PAGE_SIZE = 20