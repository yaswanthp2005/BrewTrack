import { cn } from '@/lib/utils'

export type FilterOption<T extends string = string> = {
  value: T
  label: string
}

type FilterControlsProps<T extends string = string> = {
  options: FilterOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  ariaLabel?: string
}

export function FilterControls<T extends string = string>({
  options,
  value,
  onChange,
  className,
  ariaLabel = 'Filter',
}: FilterControlsProps<T>) {
  return (
    <div
      className={cn(
        '-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className,
      )}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              'focus-visible:ring-ring shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2',
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}