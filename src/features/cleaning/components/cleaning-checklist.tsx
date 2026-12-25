import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

export type ChecklistUiItem = {
  checklistItemId: string
  taskName: string
  isRequired: boolean
  isCompleted: boolean
}

type CleaningChecklistProps = {
  items: ChecklistUiItem[]
  onToggle: (checklistItemId: string, completed: boolean) => void
  disabled?: boolean
}

export function CleaningChecklist({
  items,
  onToggle,
  disabled,
}: CleaningChecklistProps) {
  const completedRequired = items.filter((i) => i.isRequired && i.isCompleted).length
  const totalRequired = items.filter((i) => i.isRequired).length
  const progress =
    totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 100

  return (
    <ChecklistProgressSection
      progress={progress}
      totalRequired={totalRequired}
      completedRequired={completedRequired}
    >
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.checklistItemId}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onToggle(item.checklistItemId, !item.isCompleted)}
              className={cn(
                'flex min-h-12 w-full items-start gap-3 rounded-lg border px-3 py-3 text-left text-sm transition-colors',
                item.isCompleted
                  ? 'border-primary/40 bg-primary/5'
                  : 'border-border bg-card hover:bg-muted/40',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border',
                  item.isCompleted
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'border-muted-foreground/40 bg-background',
                )}
                aria-hidden
              >
                {item.isCompleted ? <Check className="size-4" /> : null}
              </span>
              <span className="flex-1 leading-snug">
                {item.taskName}
                {item.isRequired ? (
                  <span className="text-destructive ml-1 text-xs">*</span>
                ) : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </ChecklistProgressSection>
  )
}

function ChecklistProgressSection({
  progress,
  totalRequired,
  completedRequired,
  children,
}: {
  progress: number
  totalRequired: number
  completedRequired: number
  children: ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium">Checklist</span>
          <span className="text-muted-foreground tabular-nums">
            {completedRequired}/{totalRequired} required
          </span>
        </div>
        <div className="bg-muted h-2 overflow-hidden rounded-full">
          <div
            className="bg-primary h-full transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      {children}
    </div>
  )
}