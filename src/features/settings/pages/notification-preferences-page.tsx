import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import {
  fetchNotificationPreferences,
  saveNotificationPreference,
  type NotificationType,
} from '@/features/settings/api/settings-api'
import {
  NOTIFICATION_TYPE_LABELS,
  NOTIFICATION_TYPES,
} from '@/features/notifications/lib/notification-labels'

export function NotificationPreferencesPage() {
  const queryClient = useQueryClient()
  const prefsQuery = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: fetchNotificationPreferences,
  })

  const saveMutation = useMutation({
    mutationFn: async (next: { type: NotificationType; enabled: boolean }) => {
      await saveNotificationPreference(next.type, next.enabled)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notification-preferences'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('Preference saved')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const disabledMap = new Map(
    (prefsQuery.data ?? []).map((p) => [p.notification_type, !p.in_app_enabled]),
  )

  if (prefsQuery.isLoading) return <LoadingState rows={4} />
  if (prefsQuery.isError) {
    return <ErrorState onRetry={() => void prefsQuery.refetch()} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification preferences"
        description="Control which notification types appear in your inbox. Disabled types remain in the database for compliance but are hidden here."
      />
      <ul className="space-y-2">
        {NOTIFICATION_TYPES.map((type) => {
          const hidden = disabledMap.get(type) ?? false
          const enabled = !hidden
          return (
            <li
              key={type}
              className="border-border bg-card flex min-h-11 items-center justify-between gap-3 rounded-lg border px-4 py-3"
            >
              <span className="text-sm font-medium">
                {NOTIFICATION_TYPE_LABELS[type]}
              </span>
              <Button
                type="button"
                size="sm"
                variant={enabled ? 'secondary' : 'outline'}
                disabled={saveMutation.isPending}
                onClick={() =>
                  saveMutation.mutate({ type, enabled: !enabled })
                }
              >
                {enabled ? 'On' : 'Off'}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}