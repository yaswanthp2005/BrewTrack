import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/features/auth/hooks/use-auth'

export function SettingsPage() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutOpen(false)
    await signOut()
    setSigningOut(false)
    toast.success('Signed out')
    navigate('/login', { replace: true })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Preferences and session controls."
      />
      <section className="border-border bg-card space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Session</h2>
        <p className="text-muted-foreground text-sm">
          Sign out on this device. You will need your work email and password to
          return.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={signingOut}
          onClick={() => setSignOutOpen(true)}
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
      </section>
      <Separator />
      <Button variant="ghost" size="sm" asChild>
        <Link to="/update-password">Change password</Link>
      </Button>
      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Sign out?"
        description="You will need to sign in again to access BrewTrack."
        confirmLabel="Sign out"
        variant="destructive"
        onConfirm={() => void handleSignOut()}
      />
    </div>
  )
}