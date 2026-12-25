import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

type SettingsNavLinkProps = {
  to: string
  title: string
  description: string
  className?: string
}

export function SettingsNavLink({
  to,
  title,
  description,
  className,
}: SettingsNavLinkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'border-border bg-card hover:bg-muted/40 flex min-h-11 items-center justify-between gap-3 rounded-lg border p-4 transition-colors',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
      </div>
      <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
    </Link>
  )
}