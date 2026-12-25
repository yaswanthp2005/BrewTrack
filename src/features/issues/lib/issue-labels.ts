import type { Database } from '@/types/database'

export type IssueStatus = Database['public']['Enums']['issue_status']
export type IssuePriority = Database['public']['Enums']['task_priority']

export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  open: 'Reported',
  acknowledged: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const ISSUE_PRIORITY_LABELS: Record<IssuePriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Critical',
}

export const ISSUE_STATUSES = [
  'open',
  'acknowledged',
  'in_progress',
  'resolved',
  'closed',
] as const satisfies readonly IssueStatus[]

export const ISSUE_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
] as const satisfies readonly IssuePriority[]