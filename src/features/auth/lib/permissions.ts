import type { UserRole } from '@/features/auth/lib/roles'

/** Fine-grained capabilities used in routes and UI. */
export type Permission =
  | 'route:dashboard'
  | 'route:machines'
  | 'route:machines-manage'
  | 'route:scan'
  | 'route:cleaning-logs'
  | 'route:maintenance'
  | 'route:issues'
  | 'route:locations'
  | 'route:profile'
  | 'route:settings'
  | 'route:notifications'
  | 'route:reports'
  | 'action:submit-cleaning'
  | 'action:upload-cleaning-photos'
  | 'action:manage-users'
  | 'action:manage-schedules'
  | 'action:view-analytics'
  | 'action:update-assigned-maintenance'
  | 'action:add-maintenance-records'
  | 'action:resolve-assigned-issues'
  | 'action:report-issues'
  | 'action:view-audit'

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  admin: new Set([
    'route:dashboard',
    'route:machines',
    'route:machines-manage',
    'route:scan',
    'route:cleaning-logs',
    'route:maintenance',
    'route:issues',
    'route:locations',
    'route:profile',
    'route:settings',
    'route:notifications',
    'action:submit-cleaning',
    'action:upload-cleaning-photos',
    'action:manage-users',
    'action:manage-schedules',
    'action:view-analytics',
    'action:update-assigned-maintenance',
    'action:add-maintenance-records',
    'action:resolve-assigned-issues',
    'action:report-issues',
    'route:reports',
    'action:view-audit',
  ]),
  cleaning_staff: new Set([
    'route:dashboard',
    'route:machines',
    'route:scan',
    'route:cleaning-logs',
    'route:profile',
    'route:settings',
    'route:notifications',
    'action:submit-cleaning',
    'action:upload-cleaning-photos',
  ]),
  technician: new Set([
    'route:dashboard',
    'route:machines',
    'route:maintenance',
    'route:issues',
    'route:profile',
    'route:settings',
    'route:notifications',
    'action:update-assigned-maintenance',
    'action:add-maintenance-records',
    'action:resolve-assigned-issues',
    'action:report-issues',
  ]),
  employee: new Set([
    'route:dashboard',
    'route:machines',
    'route:issues',
    'route:profile',
    'route:settings',
    'route:notifications',
    'action:report-issues',
  ]),
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission)
}

export function hasAnyPermission(
  role: UserRole,
  permissions: readonly Permission[],
): boolean {
  return permissions.some((p) => hasPermission(role, p))
}

/** Maps app paths to required route permissions. */
export function permissionForPath(pathname: string): Permission | null {
  if (pathname === '/' || pathname === '/dashboard') {
    return 'route:dashboard'
  }
  if (pathname === '/machines/new') {
    return 'route:machines-manage'
  }
  if (/^\/machines\/[^/]+\/clean$/.test(pathname)) {
    return 'route:machines'
  }
  if (/^\/machines\/[^/]+\/report-issue$/.test(pathname)) {
    return 'action:report-issues'
  }
  if (/^\/machines\/[^/]+\/edit$/.test(pathname)) {
    return 'route:machines-manage'
  }
  if (pathname === '/machines' || /^\/machines\/[^/]+$/.test(pathname)) {
    return 'route:machines'
  }
  if (pathname === '/scan' || pathname.startsWith('/scan/')) {
    return 'route:scan'
  }
  if (pathname === '/cleaning-logs' || pathname.startsWith('/cleaning-logs/')) {
    return 'route:cleaning-logs'
  }
  if (pathname === '/maintenance' || pathname.startsWith('/maintenance/')) {
    return 'route:maintenance'
  }
  if (pathname === '/issues' || pathname.startsWith('/issues/')) {
    return 'route:issues'
  }
  if (pathname === '/locations' || pathname.startsWith('/locations/')) {
    return 'route:locations'
  }
  if (pathname === '/profile') {
    return 'route:profile'
  }
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    if (pathname === '/settings/audit') {
      return 'action:view-audit'
    }
    if (
      pathname === '/settings/users' ||
      pathname === '/settings/models' ||
      pathname === '/settings/checklists' ||
      pathname === '/settings/application'
    ) {
      return 'action:manage-users'
    }
    return 'route:settings'
  }
  if (pathname === '/profile/edit') {
    return 'route:profile'
  }
  if (pathname === '/notifications' || pathname.startsWith('/notifications/')) {
    return 'route:notifications'
  }
  if (pathname === '/cleaning-schedules') {
    return 'action:manage-schedules'
  }
  if (pathname === '/reports' || pathname.startsWith('/reports/')) {
    return 'route:reports'
  }
  if (pathname === '/settings/audit' || pathname.startsWith('/settings/audit/')) {
    return 'action:view-audit'
  }
  return null
}

export function canAccessPath(role: UserRole, pathname: string): boolean {
  const permission = permissionForPath(pathname)
  if (!permission) {
    return true
  }
  return hasPermission(role, permission)
}