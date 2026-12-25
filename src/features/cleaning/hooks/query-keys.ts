import type { CleaningLogsFilter } from '@/features/cleaning/lib/cleaning-schemas'
import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'

export const cleaningKeys = {
  all: ['cleaning'] as const,
  lists: () => [...cleaningKeys.all, 'list'] as const,
  list: (filters: CleaningLogsFilter) => [...cleaningKeys.lists(), filters] as const,
  checklists: (modelId: string, type: CleaningType) =>
    [...cleaningKeys.all, 'checklist', modelId, type] as const,
  schedules: (machineId: string) =>
    [...cleaningKeys.all, 'schedules', machineId] as const,
  adminChecklists: () => [...cleaningKeys.all, 'admin-checklists'] as const,
}