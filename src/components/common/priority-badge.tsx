import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type Priority = 'low' | 'medium' | 'high' | 'urgent'

const styles: Record<Priority, string> = {
  low: 'border-border bg-muted text-muted-foreground',
  medium: 'border-primary/25 bg-primary/5 text-foreground',
  high: 'border-warning/35 bg-warning/10 text-warning-foreground',
  urgent: 'border-destructive/30 bg-destructive/10 text-destructive',
}

const labels: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Critical',
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: Priority
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn('font-normal', styles[priority], className)}>
      {labels[priority]}
    </Badge>
  )
}