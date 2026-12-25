import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { sampleUser } from '@/features/dashboard/data/sample-dashboard'

export function ProfilePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your BrewTrack account and assignment details."
      />
      <div className="border-border bg-card space-y-3 rounded-lg border p-4 text-sm">
        <Row label="Name" value={sampleUser.name} />
        <Row label="Role" value={sampleUser.role} />
        <Row label="Region" value={sampleUser.locationLabel} />
      </div>
      <Separator />
      <Button variant="outline" className="w-full sm:w-auto" asChild>
        <Link to="/settings">Account settings</Link>
      </Button>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}