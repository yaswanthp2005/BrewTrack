import type { Database } from '@/types/database'

export type NotificationType = Database['public']['Enums']['notification_type']

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  cleaning_due: 'Cleaning',
  cleaning_overdue: 'Cleaning overdue',
  maintenance_due: 'Maintenance',
  issue_assigned: 'Issue',
  issue_update: 'Issue update',
  issue_reported: 'Issue reported',
  machine_unavailable: 'Downtime',
  maintenance_assigned: 'Maintenance',
  maintenance_completed: 'Maintenance done',
  general: 'General',
}

export const NOTIFICATION_TYPES = Object.keys(
  NOTIFICATION_TYPE_LABELS,
) as NotificationType[]

export const NOTIFICATION_FILTER_TYPES = [
  'all',
  'cleaning_due',
  'cleaning_overdue',
  'maintenance_due',
  'maintenance_assigned',
  'maintenance_completed',
  'issue_assigned',
  'issue_reported',
  'machine_unavailable',
  'general',
] as const

export type NotificationFilterType = (typeof NOTIFICATION_FILTER_TYPES)[number]