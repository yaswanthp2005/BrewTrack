import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export function SettingsPage() {
  const [signOutOpen, setSignOutOpen] = useState(false)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Preferences and session controls."
      />
      <section className="border-border bg-card space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Session</h2>
        <p className="text-muted-foreground text-sm">
          Sign out will be wired to Supabase Auth. The dialog below demonstrates
          the confirmation pattern.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSignOutOpen(true)}
        >
          Sign out
        </Button>
      </section>
      <Separator />
      <Button variant="ghost" size="sm" asChild>
        <Link to="/login">Go to login screen</Link>
      </Button>
      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Sign out?"
        description="You will need to sign in again to access BrewTrack."
        confirmLabel="Sign out"
        variant="destructive"
        onConfirm={() => {
          setSignOutOpen(false)
          toast.success('Signed out (preview)')
        }}
      />
    </div>
  )
}