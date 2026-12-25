import { useMemo } from 'react'

import { useAuth } from '@/features/auth/hooks/use-auth'
import {
  canAccessPath,
  hasPermission,
  type Permission,
} from '@/features/auth/lib/permissions'
import type { UserRole } from '@/features/auth/lib/roles'

export function usePermissions() {
  const { role, hasPermission: has } = useAuth()

  return useMemo(
    () => ({
      role,
      hasPermission: (permission: Permission) => has(permission),
      canAccessPath: (pathname: string) =>
        role !== null && canAccessPath(role, pathname),
    }),
    [role, has],
  )
}

/** For unit tests and non-React callers. */
export function roleHasPermission(role: UserRole, permission: Permission) {
  return hasPermission(role, permission)
}