import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { FormTextField } from '@/components/common/form-field'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { updateOwnProfile } from '@/features/auth/api/profile-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { formatRoleLabel } from '@/features/auth/lib/roles'

const schema = z.object({
  fullName: z.string().min(1, 'Enter your name.').max(120),
})

type FormValues = z.infer<typeof schema>

export function ProfileEditPage() {
  const navigate = useNavigate()
  const { profile, isLoading, refreshProfile } = useAuth()
  const [saving, setSaving] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: {
      fullName: profile?.full_name?.trim() || profile?.email || '',
    },
  })

  if (isLoading || !profile) {
    return (
      <div className="space-y-2">
        <p className="text-muted-foreground text-sm">Loading profile…</p>
        <LoadingState rows={2} />
      </div>
    )
  }

  async function onSubmit(values: FormValues) {
    setSaving(true)
    try {
      await updateOwnProfile({ fullName: values.fullName })
      await refreshProfile()
      toast.success('Profile updated')
      navigate('/profile')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update profile.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
      <PageHeader
        title="Edit profile"
        description={`${profile.email} · ${formatRoleLabel(profile.role)}`}
      />
      <FormTextField
        id="full-name"
        label="Display name"
        className="max-w-md"
        {...form.register('fullName')}
        error={form.formState.errors.fullName?.message}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" asChild>
          <Link to="/profile">Cancel</Link>
        </Button>
      </div>
    </form>
  )
}