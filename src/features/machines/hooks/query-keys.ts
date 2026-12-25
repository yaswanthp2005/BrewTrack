import type { MachinesListFilters } from '@/features/machines/types'

export const machineKeys = {
  all: ['machines'] as const,
  lists: () => [...machineKeys.all, 'list'] as const,
  list: (filters: MachinesListFilters) =>
    [...machineKeys.lists(), filters] as const,
  details: () => [...machineKeys.all, 'detail'] as const,
  detail: (id: string) => [...machineKeys.details(), id] as const,
  cleaningLogs: (id: string) => [...machineKeys.detail(id), 'cleaning'] as const,
  maintenance: (id: string) => [...machineKeys.detail(id), 'maintenance'] as const,
  issues: (id: string) => [...machineKeys.detail(id), 'issues'] as const,
  stats: () => [...machineKeys.all, 'stats'] as const,
  recent: () => [...machineKeys.all, 'recent'] as const,
  upcoming: () => [...machineKeys.all, 'upcoming'] as const,
  byLocation: (locationId: string) =>
    [...machineKeys.all, 'by-location', locationId] as const,
}