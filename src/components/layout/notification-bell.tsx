import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { useUnreadNotificationCount } from '@/features/notifications/hooks/use-notifications'
import { cn } from '@/lib/utils'

export function NotificationBell({ className }: { className?: string }) {
  const countQuery = useUnreadNotificationCount()
  const unread = countQuery.data ?? 0

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn('relative shrink-0', className)}
      asChild
    >
      <Link to="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
        <Bell className="size-5" />
        {unread > 0 ? (
          <span className="bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.6rem] font-semibold tabular-nums">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </Link>
    </Button>
  )
}