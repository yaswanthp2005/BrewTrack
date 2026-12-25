import { useQuery } from '@tanstack/react-query'

import {
  fetchDashboardAnalytics,
  fetchDashboardAttention,
  fetchDashboardRecentActivity,
  fetchDashboardSummary,
  fetchDashboardUpcomingCleaning,
  fetchEmployeeIssues,
  fetchTechnicianWorkload,
  type AnalyticsFilters,
} from '@/features/dashboard/api/dashboard-api'
import { useAuth } from '@/features/auth/hooks/use-auth'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: () => [...dashboardKeys.all, 'summary'] as const,
  attention: () => [...dashboardKeys.all, 'attention'] as const,
  upcoming: (staffId?: string) =>
    [...dashboardKeys.all, 'upcoming', staffId ?? 'all'] as const,
  activity: () => [...dashboardKeys.all, 'activity'] as const,
  analytics: (filters: AnalyticsFilters) =>
    [...dashboardKeys.all, 'analytics', filters] as const,
  employeeIssues: (userId: string) =>
    [...dashboardKeys.all, 'employee-issues', userId] as const,
  technicianWorkload: (userId: string) =>
    [...dashboardKeys.all, 'technician-workload', userId] as const,
}

const STALE_MS = 60_000

export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: fetchDashboardSummary,
    staleTime: STALE_MS,
  })
}

export function useDashboardAttention() {
  return useQuery({
    queryKey: dashboardKeys.attention(),
    queryFn: () => fetchDashboardAttention(12),
    staleTime: STALE_MS,
  })
}

export function useDashboardUpcomingCleaning(staffOnly?: boolean) {
  const { user } = useAuth()
  const staffId = staffOnly && user?.id ? user.id : undefined
  return useQuery({
    queryKey: dashboardKeys.upcoming(staffId),
    queryFn: () => fetchDashboardUpcomingCleaning(12, staffId),
    staleTime: STALE_MS,
  })
}

export function useDashboardRecentActivity() {
  return useQuery({
    queryKey: dashboardKeys.activity(),
    queryFn: () => fetchDashboardRecentActivity(15),
    staleTime: STALE_MS,
  })
}

export function useDashboardAnalytics(filters: AnalyticsFilters, enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.analytics(filters),
    queryFn: () => fetchDashboardAnalytics(filters),
    enabled,
    staleTime: STALE_MS,
  })
}

export function useEmployeeIssues() {
  const { user } = useAuth()
  return useQuery({
    queryKey: dashboardKeys.employeeIssues(user?.id ?? ''),
    queryFn: () => fetchEmployeeIssues(user!.id),
    enabled: Boolean(user?.id),
    staleTime: STALE_MS,
  })
}

export function useTechnicianWorkload() {
  const { user } = useAuth()
  return useQuery({
    queryKey: dashboardKeys.technicianWorkload(user?.id ?? ''),
    queryFn: () => fetchTechnicianWorkload(user!.id),
    enabled: Boolean(user?.id),
    staleTime: STALE_MS,
  })
}