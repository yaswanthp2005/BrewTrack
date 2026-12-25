import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  completeMaintenanceTask,
  createMaintenanceTask,
  fetchMaintenanceTasksPage,
  updateMaintenanceTask,
} from '@/features/maintenance/api/maintenance-api'
import type { MaintenanceListFilters } from '@/features/maintenance/lib/maintenance-schemas'
import type { MaintenanceTaskStatus, TaskPriority } from '@/features/maintenance/lib/maintenance-labels'
import { machineKeys } from '@/features/machines/hooks/query-keys'

export const maintenanceKeys = {
  all: ['maintenance-tasks'] as const,
  lists: () => [...maintenanceKeys.all, 'list'] as const,
  list: (f: MaintenanceListFilters) => [...maintenanceKeys.lists(), f] as const,
}

export function useMaintenanceTasksInfinite(filters: MaintenanceListFilters) {
  return useInfiniteQuery({
    queryKey: maintenanceKeys.list(filters),
    queryFn: ({ pageParam }) =>
      fetchMaintenanceTasksPage(filters, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (last, _p, lastPageParam) =>
      last.hasMore ? (lastPageParam as number) + 1 : undefined,
  })
}

export function useCreateMaintenanceTaskMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createMaintenanceTask,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.lists() })
    },
  })
}

export function useUpdateMaintenanceTaskMutation(taskId: string, machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: {
      status?: MaintenanceTaskStatus
      assignedTo?: string | null
      priority?: TaskPriority
      dueDate?: string | null
    }) => updateMaintenanceTask(taskId, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: machineKeys.maintenance(machineId) })
    },
  })
}

export function useCompleteMaintenanceMutation(_taskId: string, machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: completeMaintenanceTask,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: machineKeys.maintenance(machineId) })
      void queryClient.invalidateQueries({ queryKey: machineKeys.detail(machineId) })
      void queryClient.invalidateQueries({ queryKey: ['machine-timeline', machineId] })
    },
  })
}