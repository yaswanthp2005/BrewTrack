import type { LucideIcon } from 'lucide-react'
import { Construction } from 'lucide-react'

import { PageHeader } from '@/components/common/page-header'
import { EmptyState } from '@/components/common/empty-state'

type SectionPlaceholderProps = {
  title: string
  description: string
  icon?: LucideIcon
}

export function SectionPlaceholder({
  title,
  description,
  icon = Construction,
}: SectionPlaceholderProps) {
  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={icon}
        title="Coming soon"
        description="This screen is wired for navigation and UX. Business logic and Supabase integration will be added next."
      />
    </div>
  )
}