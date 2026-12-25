import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'
import type { NotificationFilterType } from '@/features/notifications/lib/notification-labels'

export type NotificationRow = Tables<'notifications'>

const PAGE_SIZE = 25

export async function fetchNotificationsPage(
  page: number,
  filter: NotificationFilterType,
  unreadOnly: boolean,
): Promise<{ items: NotificationRow[]; hasMore: boolean }> {
  const supabase = getSupabase()
  const from = page * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (filter !== 'all') {
    query = query.eq('type', filter)
  }
  if (unreadOnly) {
    query = query.eq('is_read', false)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load notifications.'))
  }

  let hidden = new Set<string>()
  const prefsResult = await supabase
    .from('notification_preferences')
    .select('notification_type, in_app_enabled')
    .eq('in_app_enabled', false)
  if (!prefsResult.error) {
    hidden = new Set((prefsResult.data ?? []).map((p) => p.notification_type))
  }
  const items = (data ?? []).filter((row) => !hidden.has(row.type))
  return { items, hasMore: items.length === PAGE_SIZE }
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const supabase = getSupabase()
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false)

  if (error) {
    if (error.code === '42P01') return 0
    throw new Error(toUserDbMessage(error, 'Unable to load notification count.'))
  }
  return count ?? 0
}

export async function markNotificationRead(id: string): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update notification.'))
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to mark all as read.'))
  }
}