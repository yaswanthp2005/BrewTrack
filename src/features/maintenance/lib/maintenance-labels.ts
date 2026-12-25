import type { Database } from '@/types/database'

export type MaintenanceTaskStatus =
  Database['public']['Enums']['maintenance_task_status']
export type TaskPriority = Database['public']['Enums']['task_priority']

export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceTaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const MAINTENANCE_STATUSES = [
  'pending',
  'in_progress',
  'completed',
  'cancelled',
] as const satisfies readonly MaintenanceTaskStatus[]

export const TASK_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
] as const satisfies readonly TaskPriority[]