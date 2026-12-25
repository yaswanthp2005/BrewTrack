import { Navigate } from 'react-router-dom'

import { AuthLoadingScreen } from '@/features/auth/components/auth-loading-screen'
import { useAuth } from '@/features/auth/hooks/use-auth'

type GuestRouteProps = {
  children: React.ReactNode
}

/** Auth screens: send signed-in users to the dashboard. */
export function GuestRoute({ children }: GuestRouteProps) {
  const { isLoading, isAuthenticated } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}