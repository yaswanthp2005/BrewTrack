import { Badge } from '@/components/ui/badge'
import {
  CLEANING_STATUS_LABELS,
  type CleaningDueStatus,
} from '@/features/cleaning/lib/cleaning-status'
import { cn } from '@/lib/utils'

const styles: Record<CleaningDueStatus, string> = {
  up_to_date:
    'border-success/25 bg-success/10 text-success',
  due_soon:
    'border-warning/30 bg-warning/15 text-warning-foreground',
  overdue:
    'border-destructive/25 bg-destructive/10 text-destructive',
}

export function CleaningDueBadge({
  status,
  className,
}: {
  status: CleaningDueStatus
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn('font-normal', styles[status], className)}>
      {CLEANING_STATUS_LABELS[status]}
    </Badge>
  )
}