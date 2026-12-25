import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { FormSelectField } from '@/components/common/form-field'
import { PageHeader } from '@/components/common/page-header'
import { LoadingState } from '@/components/common/loading-state'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsInfinite,
} from '@/features/notifications/hooks/use-notifications'
import {
  NOTIFICATION_FILTER_TYPES,
  NOTIFICATION_TYPE_LABELS,
  type NotificationFilterType,
} from '@/features/notifications/lib/notification-labels'
import { resolveNotificationHref } from '@/features/notifications/lib/notification-link'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { usePermissions } from '@/features/auth/hooks/use-permissions'

const filterOptions = NOTIFICATION_FILTER_TYPES.map((value) => ({
  value,
  label:
    value === 'all'
      ? 'All types'
      : (NOTIFICATION_TYPE_LABELS[value] ?? value),
}))

export function NotificationsPage() {
  const navigate = useNavigate()
  const { hasPermission } = usePermissions()
  const canManageSchedules = hasPermission('action:manage-schedules')
  const [typeFilter, setTypeFilter] = useState<NotificationFilterType>('all')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const deferredFilter = useDeferredValue(typeFilter)

  const listQuery = useNotificationsInfinite(deferredFilter, unreadOnly)
  const markRead = useMarkNotificationReadMutation()
  const markAll = useMarkAllNotificationsReadMutation()

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [listQuery.data],
  )

  async function openNotification(id: string, href: string | null, isRead: boolean) {
    if (!isRead) {
      try {
        await markRead.mutateAsync(id)
      } catch {
        /* still navigate */
      }
    }
    if (href) navigate(href)
  }

  return (
    <div className="space-y-4 pb-6">
      <PageHeader
        title="Notifications"
        description="Alerts for cleaning, maintenance, and issues."
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={markAll.isPending}
            onClick={() => void markAll.mutateAsync()}
          >
            Mark all read
          </Button>
        }
      />

      <div className="flex flex-wrap items-end gap-3">
        <FormSelectField
          id="notif-type"
          label="Type"
          className="min-w-40 flex-1"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as NotificationFilterType)}
          options={filterOptions}
        />
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="size-4 rounded border"
          />
          Unread only
        </label>
      </div>

      {listQuery.isLoading ? <LoadingState rows={4} /> : null}
      {listQuery.isError ? <ErrorState onRetry={() => void listQuery.refetch()} /> : null}
      {!listQuery.isLoading && items.length === 0 ? (
        <EmptyState title="No notifications" description="You're all caught up." />
      ) : null}

      <ul className="space-y-2">
        {items.map((n) => {
          const href = resolveNotificationHref(n)
          const content = (
            <div
              className={cn(
                'border-border bg-card flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-left text-sm',
                !n.is_read && 'border-primary/25 bg-primary/5',
                href && 'hover:bg-muted/40 cursor-pointer',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('font-medium', !n.is_read && 'text-foreground')}>
                  {n.title}
                </span>
                <span className="text-muted-foreground shrink-0 text-[0.65rem] uppercase">
                  {NOTIFICATION_TYPE_LABELS[n.type]}
                </span>
              </div>
              {n.message ? (
                <p className="text-muted-foreground text-xs leading-snug">{n.message}</p>
              ) : null}
              <p className="text-muted-foreground text-xs tabular-nums">
                {formatMachineDate(n.created_at)}
              </p>
            </div>
          )

          return (
            <li key={n.id}>
              {href ? (
                <button
                  type="button"
                  className="w-full"
                  onClick={() => void openNotification(n.id, href, n.is_read)}
                >
                  {content}
                </button>
              ) : (
                <StaticNotificationRow
                  onMarkRead={() => {
                    if (!n.is_read) void markRead.mutateAsync(n.id)
                  }}
                >
                  {content}
                </StaticNotificationRow>
              )}
            </li>
          )
        })}
      </ul>

      {listQuery.hasNextPage ? (
        <Button
          variant="outline"
          className="w-full"
          disabled={listQuery.isFetchingNextPage}
          onClick={() => void listQuery.fetchNextPage()}
        >
          Load more
        </Button>
      ) : null}

      {canManageSchedules ? (
        <p className="text-muted-foreground text-center text-xs">
          Configure{' '}
          <Link to="/cleaning-schedules" className="text-primary underline">
            cleaning schedules
          </Link>
          .
        </p>
      ) : null}
    </div>
  )
}

function StaticNotificationRow({
  children,
  onMarkRead,
}: {
  children: ReactNode
  onMarkRead: () => void
}) {
  return (
    <button type="button" className="w-full" onClick={onMarkRead}>
      {children}
    </button>
  )
}