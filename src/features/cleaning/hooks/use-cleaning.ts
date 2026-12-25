import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createCleaningLogWithAttachments,
  fetchAllChecklistsAdmin,
  fetchCleaningChecklist,
  fetchCleaningLogsPage,
  fetchMachineCleaningSchedules,
  deleteChecklistItemAdmin,
  upsertChecklistItemAdmin,
  type ChecklistAdminInput,
  type CreateCleaningInput,
} from '@/features/cleaning/api/cleaning-api'
import type { CleaningLogsFilter } from '@/features/cleaning/lib/cleaning-schemas'
import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'
import { cleaningKeys } from '@/features/cleaning/hooks/query-keys'
import { machineKeys } from '@/features/machines/hooks/query-keys'

export function useCleaningChecklist(
  machineModelId: string | undefined,
  cleaningType: CleaningType,
) {
  return useQuery({
    queryKey: cleaningKeys.checklists(machineModelId ?? '', cleaningType),
    queryFn: () =>
      fetchCleaningChecklist({
        machineModelId: machineModelId!,
        cleaningType,
      }),
    enabled: Boolean(machineModelId),
  })
}

export function useMachineCleaningSchedules(machineId: string | undefined) {
  return useQuery({
    queryKey: cleaningKeys.schedules(machineId ?? ''),
    queryFn: () => fetchMachineCleaningSchedules(machineId!),
    enabled: Boolean(machineId),
  })
}

export function useCleaningLogsInfinite(filters: CleaningLogsFilter) {
  return useInfiniteQuery({
    queryKey: cleaningKeys.list(filters),
    queryFn: ({ pageParam }) => fetchCleaningLogsPage(filters, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasMore ? (lastPageParam as number) + 1 : undefined,
  })
}

function invalidateAfterCleaning(
  queryClient: ReturnType<typeof useQueryClient>,
  machineId: string,
) {
  void queryClient.invalidateQueries({ queryKey: cleaningKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: cleaningKeys.schedules(machineId) })
  void queryClient.invalidateQueries({ queryKey: machineKeys.detail(machineId) })
  void queryClient.invalidateQueries({ queryKey: machineKeys.cleaningLogs(machineId) })
  void queryClient.invalidateQueries({ queryKey: machineKeys.stats() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.recent() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.upcoming() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.lists() })
}

export function useCreateCleaningMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateCleaningInput) => createCleaningLogWithAttachments(input),
    onSuccess: () => invalidateAfterCleaning(queryClient, machineId),
  })
}

export function useAdminChecklists() {
  return useQuery({
    queryKey: cleaningKeys.adminChecklists(),
    queryFn: fetchAllChecklistsAdmin,
  })
}

export function useUpsertChecklistMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: ChecklistAdminInput }) =>
      upsertChecklistItemAdmin(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cleaningKeys.adminChecklists() })
      void queryClient.invalidateQueries({ queryKey: cleaningKeys.all })
    },
  })
}

export function useDeleteChecklistMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteChecklistItemAdmin,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cleaningKeys.adminChecklists() })
      void queryClient.invalidateQueries({ queryKey: cleaningKeys.all })
    },
  })
}