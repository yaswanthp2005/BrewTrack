import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { UserRole } from '@/features/auth/lib/roles'

export type AdminDashboardSummary = {
  role: 'admin'
  total_machines: number
  operational: number
  under_maintenance: number
  inactive: number
  cleaning_due_today: number
  cleaning_overdue: number
  open_issues: number
  pending_maintenance: number
}

export type CleaningStaffDashboardSummary = {
  role: 'cleaning_staff'
  assigned_tasks: number
  due_today: number
  overdue: number
}

export type TechnicianDashboardSummary = {
  role: 'technician'
  assigned_maintenance: number
  open_issues: number
  high_priority: number
}

export type EmployeeDashboardSummary = {
  role: 'employee'
  my_open_issues: number
  my_issues_total: number
  total_machines: number
}

export type DashboardSummary =
  | AdminDashboardSummary
  | CleaningStaffDashboardSummary
  | TechnicianDashboardSummary
  | EmployeeDashboardSummary

export type AttentionMachine = {
  machine_id: string
  name: string
  machine_code: string
  location_name: string
  reasons: string[]
}

export type UpcomingCleaningRow = {
  machine_id: string
  name: string
  machine_code: string
  location_name: string
  cleaning_type: CleaningType
  due_at: string
  assigned_staff_id: string | null
  assignee_name: string | null
  status_label: 'overdue' | 'due_today' | 'upcoming'
}

export type RecentActivityRow = {
  id: string
  kind: 'cleaning' | 'maintenance' | 'issue' | 'status_change'
  at: string
  machine_id: string
  machine_name: string
  detail: string
}

export type DashboardAnalytics = {
  cleaning_over_time: { date: string; count: number }[]
  machine_availability: {
    operational: number
    under_maintenance: number
    inactive: number
  }
  machines_by_location: { location: string; count: number }[]
  maintenance_over_time: { date: string; count: number }[]
  downtime_over_time: { date: string; minutes: number }[]
}

export type AnalyticsFilters = {
  dateFrom: string
  dateTo: string
  locationId: string | 'all'
  machineId: string | 'all'
  cleaningType: CleaningType | 'all'
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('get_dashboard_summary')
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load dashboard summary.'))
  }
  return data as DashboardSummary
}

export async function fetchDashboardAttention(limit = 10): Promise<AttentionMachine[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('get_dashboard_attention', { p_limit: limit })
  if (error) {
    if (error.code === '42883') return []
    throw new Error(toUserDbMessage(error, 'Unable to load attention list.'))
  }
  return (data ?? []) as AttentionMachine[]
}

export async function fetchDashboardUpcomingCleaning(
  limit = 10,
  staffId?: string,
): Promise<UpcomingCleaningRow[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('get_dashboard_upcoming_cleaning', {
    p_limit: limit,
    p_staff_id: staffId ?? undefined,
  })
  if (error) {
    if (error.code === '42883') return []
    throw new Error(toUserDbMessage(error, 'Unable to load upcoming cleaning.'))
  }
  return (data ?? []) as UpcomingCleaningRow[]
}

export async function fetchDashboardRecentActivity(
  limit = 12,
): Promise<RecentActivityRow[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('get_dashboard_recent_activity', {
    p_limit: limit,
  })
  if (error) {
    if (error.code === '42883') return []
    throw new Error(toUserDbMessage(error, 'Unable to load recent activity.'))
  }
  return (data ?? []) as RecentActivityRow[]
}

export async function fetchDashboardAnalytics(
  filters: AnalyticsFilters,
): Promise<DashboardAnalytics> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('get_dashboard_analytics', {
    p_date_from: filters.dateFrom,
    p_date_to: filters.dateTo,
    p_location_id: filters.locationId === 'all' ? undefined : filters.locationId,
    p_machine_id: filters.machineId === 'all' ? undefined : filters.machineId,
    p_cleaning_type: filters.cleaningType === 'all' ? undefined : filters.cleaningType,
  })
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load analytics.'))
  }
  return data as DashboardAnalytics
}

export async function fetchEmployeeIssues(userId: string) {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('issues')
    .select('id, title, status, priority, created_at, machines ( id, name, machine_code )')
    .eq('reported_by', userId)
    .order('created_at', { ascending: false })
    .limit(8)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load your issues.'))
  }
  return data ?? []
}

export async function fetchTechnicianWorkload(userId: string) {
  const supabase = getSupabase()
  const [maintenance, issues] = await Promise.all([
    supabase
      .from('maintenance_tasks')
      .select('id, title, priority, status, due_date, machines ( name, machine_code )')
      .eq('assigned_to', userId)
      .in('status', ['pending', 'in_progress'])
      .order('due_date', { ascending: true, nullsFirst: false })
      .limit(6),
    supabase
      .from('issues')
      .select('id, title, priority, status, machines ( name )')
      .eq('assigned_to', userId)
      .in('status', ['open', 'acknowledged', 'in_progress'])
      .order('priority', { ascending: false })
      .limit(6),
  ])

  if (maintenance.error) {
    throw new Error(toUserDbMessage(maintenance.error, 'Unable to load maintenance tasks.'))
  }
  if (issues.error) {
    throw new Error(toUserDbMessage(issues.error, 'Unable to load issues.'))
  }

  return {
    maintenance: maintenance.data ?? [],
    issues: issues.data ?? [],
  }
}

export function isAdminSummary(
  s: DashboardSummary,
): s is AdminDashboardSummary {
  return s.role === 'admin'
}

export function summaryRole(s: DashboardSummary): UserRole {
  return s.role
}