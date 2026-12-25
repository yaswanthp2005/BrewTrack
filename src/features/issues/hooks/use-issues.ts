import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createIssueWithAttachments,
  fetchIssueById,
  fetchIssuesPage,
  fetchTechnicianProfiles,
  updateIssue,
  setMachineOperationalStatus,
} from '@/features/issues/api/issues-api'
import type { IssuesListFilters } from '@/features/issues/lib/issue-schemas'
import type { IssuePriority, IssueStatus } from '@/features/issues/lib/issue-labels'
import { machineKeys } from '@/features/machines/hooks/query-keys'

export const issueKeys = {
  all: ['issues'] as const,
  lists: () => [...issueKeys.all, 'list'] as const,
  list: (f: IssuesListFilters) => [...issueKeys.lists(), f] as const,
  detail: (id: string) => [...issueKeys.all, 'detail', id] as const,
  technicians: () => [...issueKeys.all, 'technicians'] as const,
}

export function useIssuesInfinite(filters: IssuesListFilters) {
  return useInfiniteQuery({
    queryKey: issueKeys.list(filters),
    queryFn: ({ pageParam }) => fetchIssuesPage(filters, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (last, _p, lastPageParam) =>
      last.hasMore ? (lastPageParam as number) + 1 : undefined,
  })
}

export function useIssue(id: string | undefined) {
  return useQuery({
    queryKey: issueKeys.detail(id ?? ''),
    queryFn: () => fetchIssueById(id!),
    enabled: Boolean(id),
  })
}

export function useTechnicians() {
  return useQuery({
    queryKey: issueKeys.technicians(),
    queryFn: fetchTechnicianProfiles,
    staleTime: 120_000,
  })
}

export function useCreateIssueMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createIssueWithAttachments,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: issueKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: machineKeys.issues(machineId) })
      void queryClient.invalidateQueries({ queryKey: machineKeys.detail(machineId) })
      void queryClient.invalidateQueries({ queryKey: ['machine-timeline', machineId] })
    },
  })
}

export function useUpdateIssueMutation(issueId: string, machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: {
      status?: IssueStatus
      assignedTo?: string | null
      priority?: IssuePriority
    }) => updateIssue(issueId, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: issueKeys.detail(issueId) })
      void queryClient.invalidateQueries({ queryKey: issueKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: machineKeys.issues(machineId) })
      void queryClient.invalidateQueries({ queryKey: ['machine-timeline', machineId] })
    },
  })
}

export function useSetMachineStatusMutation(machineId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setMachineOperationalStatus,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: machineKeys.detail(machineId) })
      void queryClient.invalidateQueries({ queryKey: ['machine-timeline', machineId] })
    },
  })
}