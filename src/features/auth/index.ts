export { AuthProvider } from '@/features/auth/context/auth-context'
export { useAuth } from '@/features/auth/hooks/use-auth'
export { usePermissions } from '@/features/auth/hooks/use-permissions'
export {
  ProtectedRoute,
  RequirePermission,
  RoleRoute,
} from '@/features/auth/components/protected-route'
export { GuestRoute } from '@/features/auth/components/guest-route'
export type { UserRole } from '@/features/auth/lib/roles'
export type { Permission } from '@/features/auth/lib/permissions'