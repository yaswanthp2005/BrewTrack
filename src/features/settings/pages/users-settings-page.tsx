import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { FormSelectField, FormTextField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { adminUpdateUser, fetchUsersForAdmin } from '@/features/users/api/users-api'
import { formatRoleLabel, USER_ROLES, type UserRole } from '@/features/auth/lib/roles'
import { useAuth } from '@/features/auth/hooks/use-auth'

export function UsersSettingsPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [includeInactive, setIncludeInactive] = useState(true)

  const filters = useMemo(
    () => ({ search, includeInactive }),
    [search, includeInactive],
  )

  const usersQuery = useQuery({
    queryKey: ['admin-users', filters],
    queryFn: () => fetchUsersForAdmin(filters),
  })

  const updateMutation = useMutation({
    mutationFn: (args: {
      userId: string
      patch: Parameters<typeof adminUpdateUser>[1]
    }) => adminUpdateUser(args.userId, args.patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      toast.success('User updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users & roles"
        description="Invite users via Supabase Auth, then assign roles here."
        actions={
          <Button variant="outline" size="sm" className="min-h-11" asChild>
            <Link to="/settings">Back</Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder="Search name or email"
            aria-label="Search users"
          />
        </div>
        <label className="text-muted-foreground flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 rounded border"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
          />
          Show inactive
        </label>
      </div>

      {usersQuery.isLoading ? <LoadingState rows={4} /> : null}
      {usersQuery.isError ? (
        <ErrorState onRetry={() => void usersQuery.refetch()} />
      ) : null}

      <ul className="space-y-3">
        {(usersQuery.data ?? []).map((user) => (
          <li
            key={user.id}
            className="border-border bg-card space-y-3 rounded-lg border p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {user.full_name?.trim() || user.email}
                </p>
                <p className="text-muted-foreground text-xs">{user.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{formatRoleLabel(user.role)}</Badge>
                {!user.is_active ? <Badge variant="destructive">Inactive</Badge> : null}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormTextField
                id={`name-${user.id}`}
                label="Display name"
                defaultValue={user.full_name ?? ''}
                onBlur={(e) => {
                  const value = e.target.value.trim()
                  if (value === (user.full_name ?? '').trim()) return
                  updateMutation.mutate({
                    userId: user.id,
                    patch: { fullName: value || null },
                  })
                }}
              />
              <FormSelectField
                id={`role-${user.id}`}
                label="Role"
                value={user.role}
                disabled={user.id === profile?.id}
                onChange={(e) => {
                  const role = e.target.value as UserRole
                  if (role === user.role) return
                  updateMutation.mutate({ userId: user.id, patch: { role } })
                }}
                options={USER_ROLES.map((r) => ({
                  value: r,
                  label: formatRoleLabel(r),
                }))}
              />
            </div>
            {user.id !== profile?.id ? (
              <Button
                type="button"
                size="sm"
                variant={user.is_active ? 'outline' : 'secondary'}
                className="min-h-11"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    userId: user.id,
                    patch: { isActive: !user.is_active },
                  })
                }
              >
                {user.is_active ? 'Deactivate user' : 'Reactivate user'}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}