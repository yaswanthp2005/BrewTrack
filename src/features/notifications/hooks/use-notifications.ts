import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect } from 'react'

import {
  fetchNotificationsPage,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/features/notifications/api/notifications-api'
import type { NotificationFilterType } from '@/features/notifications/lib/notification-labels'
import type { RealtimeChannel } from '@supabase/supabase-js'

import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/hooks/use-auth'

let notificationRealtimeRefCount = 0
let notificationRealtimeChannel: RealtimeChannel | null = null
let notificationRealtimeUserId: string | null = null

function acquireNotificationRealtimeSubscription(
  userId: string,
  onChange: () => void,
): () => void {
  const supabase = getSupabase()

  if (notificationRealtimeChannel && notificationRealtimeUserId !== userId) {
    void supabase.removeChannel(notificationRealtimeChannel)
    notificationRealtimeChannel = null
    notificationRealtimeRefCount = 0
  }

  notificationRealtimeRefCount++

  if (!notificationRealtimeChannel) {
    notificationRealtimeUserId = userId
    notificationRealtimeChannel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        onChange,
      )
      .subscribe()
  }

  return () => {
    notificationRealtimeRefCount = Math.max(0, notificationRealtimeRefCount - 1)
    if (notificationRealtimeRefCount === 0 && notificationRealtimeChannel) {
      void supabase.removeChannel(notificationRealtimeChannel)
      notificationRealtimeChannel = null
      notificationRealtimeUserId = null
    }
  }
}

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (filter: NotificationFilterType, unreadOnly: boolean) =>
    [...notificationKeys.all, 'list', filter, unreadOnly] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
}

export function useNotificationsInfinite(
  filter: NotificationFilterType,
  unreadOnly: boolean,
) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(filter, unreadOnly),
    queryFn: ({ pageParam }) =>
      fetchNotificationsPage(pageParam as number, filter, unreadOnly),
    initialPageParam: 0,
    getNextPageParam: (last, _p, lastPageParam) =>
      last.hasMore ? (lastPageParam as number) + 1 : undefined,
    staleTime: 30_000,
  })
}

export function useUnreadNotificationCount() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: fetchUnreadNotificationCount,
    enabled: Boolean(user),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    if (!user?.id) return
    return acquireNotificationRealtimeSubscription(user.id, () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    })
  }, [user?.id, queryClient])

  return query
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}