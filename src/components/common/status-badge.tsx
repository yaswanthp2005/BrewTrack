import type { ComponentProps } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type MachineStatus =
  | 'operational'
  | 'cleaning_due'
  | 'attention'
  | 'maintenance'
  | 'offline'

const statusConfig: Record<
  MachineStatus,
  { label: string; className: string }
> = {
  operational: {
    label: 'Operational',
    className:
      'bg-success/12 text-success border-success/20 border dark:bg-success/15',
  },
  cleaning_due: {
    label: 'Cleaning due',
    className:
      'bg-warning/15 text-warning-foreground border-warning/25 border',
  },
  attention: {
    label: 'Needs attention',
    className: 'bg-destructive/10 text-destructive border-destructive/20 border',
  },
  maintenance: {
    label: 'In maintenance',
    className: 'bg-accent text-accent-foreground border-border border',
  },
  offline: {
    label: 'Offline',
    className: 'bg-muted text-muted-foreground border-border border',
  },
}

type StatusBadgeProps = Omit<ComponentProps<typeof Badge>, 'variant'> & {
  status: MachineStatus
}

export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <Badge
      variant="outline"
      className={cn('font-normal', config.className, className)}
      {...props}
    >
      {config.label}
    </Badge>
  )
}