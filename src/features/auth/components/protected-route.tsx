import { Navigate, useLocation } from 'react-router-dom'

import { AuthLoadingScreen } from '@/features/auth/components/auth-loading-screen'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import type { Permission } from '@/features/auth/lib/permissions'

type ProtectedRouteProps = {
  children: React.ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isLoading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated) {
    const redirect = `${location.pathname}${location.search}${location.hash}`
    return (
      <Navigate
        to="/login"
        replace
        state={{ redirectTo: redirect === '/' ? '/dashboard' : redirect }}
      />
    )
  }

  return <>{children}</>
}

type RequirePermissionProps = {
  permission: Permission
  children: React.ReactNode
}

export function RequirePermission({
  permission,
  children,
}: RequirePermissionProps) {
  const { isLoading, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!hasPermission(permission)) {
    return <Navigate to="/dashboard" replace state={{ unauthorized: true }} />
  }

  return <>{children}</>
}

type RoleRouteProps = {
  children: React.ReactNode
}

/** Ensures the current path is allowed for the user's role. */
export function RoleRoute({ children }: RoleRouteProps) {
  const { isLoading, isAuthenticated } = useAuth()
  const { canAccessPath } = usePermissions()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!canAccessPath(location.pathname)) {
    return <Navigate to="/dashboard" replace state={{ unauthorized: true }} />
  }

  return <>{children}</>
}