import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function DashboardSection({
  title,
  href,
  children,
  className,
}: {
  title: string
  href?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('space-y-2.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {href ? (
          <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
            <Link to={href}>View all</Link>
          </Button>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function MetricGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-4">{children}</div>
  )
}

export function MetricTile({
  label,
  value,
  tone = 'default',
}: {
  label: string
  value: number
  tone?: 'default' | 'success' | 'warning' | 'danger'
}) {
  return (
    <article
      className={cn(
        'border-border bg-card rounded-lg border px-3 py-2.5',
        tone === 'success' && 'border-success/25',
        tone === 'warning' && 'border-warning/30',
        tone === 'danger' && 'border-destructive/25',
      )}
    >
      <p className="text-muted-foreground text-[0.65rem] leading-tight sm:text-xs">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums tracking-tight">{value}</p>
    </article>
  )
}