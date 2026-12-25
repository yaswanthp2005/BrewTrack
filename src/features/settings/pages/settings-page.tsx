import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SettingsNavLink } from '@/features/settings/components/settings-nav-link'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { usePermissions } from '@/features/auth/hooks/use-permissions'

export function SettingsPage() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const { hasPermission } = usePermissions()
  const isAdmin = hasPermission('action:manage-users')
  const canManageSchedules = hasPermission('action:manage-schedules')
  const canViewAudit = hasPermission('action:view-audit')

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
        description="Account preferences, administration, and session controls."
      />

      <section className="space-y-2">
        <h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Account
        </h2>
        <SettingsNavLink
          to="/profile/edit"
          title="Profile"
          description="Update your display name and view role details."
        />
        <SettingsNavLink
          to="/settings/notifications"
          title="Notification preferences"
          description="Choose which in-app alerts you want to see."
        />
      </section>

      {isAdmin ? (
        <section className="space-y-2">
          <h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Administration
          </h2>
          <SettingsNavLink
            to="/settings/users"
            title="Users & roles"
            description="Manage team members, roles, and active status."
          />
          <SettingsNavLink
            to="/settings/models"
            title="Machine models"
            description="Brands, models, and default cleaning intervals."
          />
          <SettingsNavLink
            to="/locations"
            title="Locations"
            description="Sites where machines are installed."
          />
          <SettingsNavLink
            to="/settings/checklists"
            title="Cleaning checklists"
            description="Global checklist tasks by cleaning type."
          />
          {canManageSchedules ? (
            <SettingsNavLink
              to="/cleaning-schedules"
              title="Cleaning frequency"
              description="Per-model defaults and per-machine overrides."
            />
          ) : null}
          <SettingsNavLink
            to="/settings/application"
            title="Application settings"
            description="Organization name, support contact, and timezone."
          />
          {canViewAudit ? (
            <SettingsNavLink
              to="/settings/audit"
              title="Audit log"
              description="Review important changes across BrewTrack."
            />
          ) : null}
          <SettingsNavLink
            to="/reports"
            title="Reports"
            description="Export inventory, cleaning, maintenance, and issue data."
          />
        </section>
      ) : null}

      <Separator />

      <section className="border-border bg-card space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Session</h2>
        <p className="text-muted-foreground text-sm">
          Sign out on this device. You will need your work email and password to return.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={signingOut}
            onClick={() => setSignOutOpen(true)}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
          <Button variant="ghost" size="sm" className="min-h-11" asChild>
            <Link to="/update-password">Change password</Link>
          </Button>
        </div>
      </section>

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