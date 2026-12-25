import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { formatRoleLabel } from '@/features/auth/lib/roles'
import { LoadingState } from '@/components/common/loading-state'

export function ProfilePage() {
  const { profile, isLoading } = useAuth()

  if (isLoading || !profile) {
    return (
      <div className="space-y-2">
        <p className="text-muted-foreground text-sm">Loading profile…</p>
        <LoadingState rows={2} />
      </div>
    )
  }

  const displayName = profile.full_name?.trim() || profile.email

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your BrewTrack account and assignment details."
      />
      <div className="border-border bg-card space-y-3 rounded-lg border p-4 text-sm">
        <Row label="Name" value={displayName} />
        <Row label="Email" value={profile.email} />
        <Row label="Role" value={formatRoleLabel(profile.role)} />
        <Row label="Status" value={profile.is_active ? 'Active' : 'Inactive'} />
      </div>
      <Separator />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="default" className="min-h-11 w-full sm:w-auto" asChild>
          <Link to="/profile/edit">Edit profile</Link>
        </Button>
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" asChild>
          <Link to="/settings">Settings</Link>
        </Button>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}