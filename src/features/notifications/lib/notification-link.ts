import type { NotificationType } from '@/features/notifications/lib/notification-labels'
import type { Tables } from '@/types/database'

type NotificationRow = Pick<
  Tables<'notifications'>,
  'type' | 'reference_id' | 'link_path'
>

export function resolveNotificationHref(row: NotificationRow): string | null {
  if (row.link_path) {
    return row.link_path
  }
  if (!row.reference_id) {
    return null
  }
  switch (row.type as NotificationType) {
    case 'issue_assigned':
    case 'issue_reported':
    case 'issue_update':
      return `/issues/${row.reference_id}`
    case 'cleaning_due':
    case 'cleaning_overdue':
    case 'machine_unavailable':
    case 'maintenance_completed':
      return `/machines/${row.reference_id}`
    case 'maintenance_due':
    case 'maintenance_assigned':
      return '/maintenance'
    default:
      return null
  }
}