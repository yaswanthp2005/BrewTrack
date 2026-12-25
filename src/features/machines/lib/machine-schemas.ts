import { z } from 'zod'

import { DB_MACHINE_STATUS_VALUES } from '@/features/machines/lib/machine-status'

const optionalTrimmed = z.string().trim().optional().or(z.literal(''))

export const machineFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a machine name (at least 2 characters).')
    .max(120, 'Machine name is too long.'),
  machineCode: optionalTrimmed.refine(
    (value) => !value || /^[A-Za-z0-9][A-Za-z0-9._-]{2,31}$/.test(value),
    'Code must be 3–32 characters (letters, numbers, . _ -).',
  ),
  brand: z
    .string()
    .trim()
    .min(1, 'Brand is required.')
    .max(80, 'Brand is too long.'),
  model: z
    .string()
    .trim()
    .min(1, 'Model is required.')
    .max(80, 'Model is too long.'),
  serialNumber: optionalTrimmed.refine(
    (value) => !value || value.length >= 3,
    'Serial number must be at least 3 characters when provided.',
  ),
  locationId: z.string().uuid('Select a location.'),
  installationDate: optionalTrimmed.refine(
    (value) => !value || !Number.isNaN(Date.parse(value)),
    'Enter a valid installation date.',
  ),
  status: z.enum(DB_MACHINE_STATUS_VALUES, {
    message: 'Select an operational status.',
  }),
  cleaningIntervalDays: z
    .number({ message: 'Enter cleaning interval in days.' })
    .int('Cleaning interval must be a whole number of days.')
    .min(1, 'Cleaning interval must be at least 1 day.')
    .max(365, 'Cleaning interval cannot exceed 365 days.'),
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes cannot exceed 2000 characters.')
    .optional()
    .or(z.literal('')),
})

export type MachineFormValues = z.infer<typeof machineFormSchema>

export const recordCleaningSchema = z.object({
  cleaningType: z.enum(['routine', 'deep', 'descale', 'sanitation', 'other'], {
    message: 'Select a cleaning type.',
  }),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
})

export type RecordCleaningFormValues = z.infer<typeof recordCleaningSchema>

export const reportIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Describe the issue in at least 3 characters.')
    .max(120, 'Title is too long.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description is too long.')
    .optional()
    .or(z.literal('')),
  priority: z.enum(['low', 'medium', 'high', 'urgent'], {
    message: 'Select a priority.',
  }),
})

export type ReportIssueFormValues = z.infer<typeof reportIssueSchema>