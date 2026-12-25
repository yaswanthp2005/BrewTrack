import type { Database } from '@/types/database'

export type CleaningType = Database['public']['Enums']['cleaning_type']

export const CLEANING_TYPES = [
  'routine',
  'sanitation',
  'deep',
  'descale',
  'other',
] as const satisfies readonly CleaningType[]

export const CLEANING_TYPE_LABELS: Record<CleaningType, string> = {
  routine: 'Daily cleaning',
  sanitation: 'Milk system cleaning',
  deep: 'Weekly deep cleaning',
  descale: 'Descaling',
  other: 'Filter cleaning or replacement',
}

export const DEFAULT_INTERVAL_BY_TYPE: Record<CleaningType, number> = {
  routine: 1,
  sanitation: 1,
  deep: 7,
  descale: 30,
  other: 14,
}

export function getCleaningTypeLabel(type: CleaningType): string {
  return CLEANING_TYPE_LABELS[type]
}