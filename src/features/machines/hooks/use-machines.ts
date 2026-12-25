import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createMachine,
  fetchMachineById,
  regenerateMachineCode,
  resolveMachineFromScanCode,
  fetchMachineCleaningLogs,
  fetchMachineDashboardStats,
  fetchMachineIssues,
  fetchMachineMaintenanceRecords,
  fetchMachinesByLocation,
  fetchMachinesPage,
  fetchRecentlyCleanedMachines,
  fetchUpcomingCleaningMachines,
  recordCleaningLog,
  reportMachineIssue,
  updateMachine,
} from '@/features/machines/api/machines-api'
import { machineKeys } from '@/features/machines/hooks/query-keys'
import type { MachineFormValues } from '@/features/machines/lib/machine-schemas'
import type { MachinesListFilters } from '@/features/machines/types'

export function useMachinesInfinite(filters: MachinesListFilters) {
  return useInfiniteQuery({
    queryKey: machineKeys.list(filters),
    queryFn: ({ pageParam }) =>
      fetchMachinesPage(filters, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasMore ? (lastPageParam as number) + 1 : undefined,
  })
}

export function useMachine(id: string | undefined) {
  return useQuery({
    queryKey: machineKeys.detail(id ?? ''),
    queryFn: () => fetchMachineById(id!),
    enabled: Boolean(id),
  })
}

export function useMachinesByLocation(locationId: string | undefined) {
  return useQuery({
    queryKey: machineKeys.byLocation(locationId ?? ''),
    queryFn: () => fetchMachinesByLocation(locationId!),
    enabled: Boolean(locationId),
  })
}

export function useMachineCleaningLogs(machineId: string | undefined) {
  return useQuery({
    queryKey: machineKeys.cleaningLogs(machineId ?? ''),
    queryFn: () => fetchMachineCleaningLogs(machineId!),
    enabled: Boolean(machineId),
  })
}

export function useMachineMaintenance(machineId: string | undefined) {
  return useQuery({
    queryKey: machineKeys.maintenance(machineId ?? ''),
    queryFn: () => fetchMachineMaintenanceRecords(machineId!),
    enabled: Boolean(machineId),
  })
}

export function useMachineIssues(machineId: string | undefined) {
  return useQuery({
    queryKey: machineKeys.issues(machineId ?? ''),
    queryFn: () => fetchMachineIssues(machineId!),
    enabled: Boolean(machineId),
  })
}

export function useMachineDashboardStats() {
  return useQuery({
    queryKey: machineKeys.stats(),
    queryFn: fetchMachineDashboardStats,
  })
}

export function useRecentlyCleanedMachines() {
  return useQuery({
    queryKey: machineKeys.recent(),
    queryFn: () => fetchRecentlyCleanedMachines(),
  })
}

export function useUpcomingCleaningMachines() {
  return useQuery({
    queryKey: machineKeys.upcoming(),
    queryFn: () => fetchUpcomingCleaningMachines(),
  })
}

function invalidateMachineLists(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: machineKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.stats() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.recent() })
  void queryClient.invalidateQueries({ queryKey: machineKeys.upcoming() })
}

export function useCreateMachineMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: MachineFormValues) => createMachine(values),
    onSuccess: () => invalidateMachineLists(queryClient),
  })
}

export function useUpdateMachineMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: MachineFormValues) => updateMachine(machineId, values),
    onSuccess: (data) => {
      queryClient.setQueryData(machineKeys.detail(machineId), data)
      invalidateMachineLists(queryClient)
    },
  })
}

export function useRecordCleaningMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: recordCleaningLog,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: machineKeys.detail(machineId) })
      void queryClient.invalidateQueries({
        queryKey: machineKeys.cleaningLogs(machineId),
      })
      invalidateMachineLists(queryClient)
    },
  })
}

export function useResolveScanCode() {
  return useMutation({
    mutationFn: (machineCode: string) => resolveMachineFromScanCode(machineCode),
  })
}

export function useRegenerateMachineCodeMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => regenerateMachineCode(machineId),
    onSuccess: (data) => {
      queryClient.setQueryData(machineKeys.detail(machineId), data)
      invalidateMachineLists(queryClient)
    },
  })
}

export function useReportIssueMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reportMachineIssue,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: machineKeys.issues(machineId),
      })
    },
  })
}