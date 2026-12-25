import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { CleaningChecklistsAdmin } from '@/features/cleaning/components/cleaning-checklists-admin'

export function ChecklistsSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cleaning checklists"
        description="Configure global checklist tasks by cleaning type."
        actions={
          <Button variant="outline" size="sm" className="min-h-11" asChild>
            <Link to="/settings">Back to settings</Link>
          </Button>
        }
      />
      <CleaningChecklistsAdmin />
    </div>
  )
}