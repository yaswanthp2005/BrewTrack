import { describe, expect, it } from 'vitest'

import {
  canAccessPath,
  hasPermission,
  permissionForPath,
} from '@/features/auth/lib/permissions'
import { USER_ROLES } from '@/features/auth/lib/roles'

describe('role permissions', () => {
  it('grants admins full module access', () => {
    expect(hasPermission('admin', 'route:locations')).toBe(true)
    expect(hasPermission('admin', 'route:machines-manage')).toBe(true)
    expect(hasPermission('admin', 'action:manage-users')).toBe(true)
    expect(canAccessPath('admin', '/machines/new')).toBe(true)
    expect(canAccessPath('admin', '/locations')).toBe(true)
  })

  it('limits cleaning staff to machines, scan, and cleaning logs', () => {
    expect(hasPermission('cleaning_staff', 'route:scan')).toBe(true)
    expect(hasPermission('cleaning_staff', 'action:submit-cleaning')).toBe(true)
    expect(hasPermission('cleaning_staff', 'route:maintenance')).toBe(false)
    expect(hasPermission('cleaning_staff', 'route:locations')).toBe(false)
    expect(canAccessPath('cleaning_staff', '/scan')).toBe(true)
    expect(canAccessPath('cleaning_staff', '/maintenance')).toBe(false)
  })

  it('allows technicians maintenance and assigned work actions', () => {
    expect(hasPermission('technician', 'route:maintenance')).toBe(true)
    expect(hasPermission('technician', 'action:update-assigned-maintenance')).toBe(
      true,
    )
    expect(hasPermission('technician', 'route:scan')).toBe(false)
    expect(canAccessPath('technician', '/issues')).toBe(true)
    expect(canAccessPath('technician', '/cleaning-logs')).toBe(false)
  })

  it('allows employees to view machines and report issues only', () => {
    expect(hasPermission('employee', 'route:machines')).toBe(true)
    expect(hasPermission('employee', 'action:report-issues')).toBe(true)
    expect(hasPermission('employee', 'route:issues')).toBe(true)
    expect(hasPermission('employee', 'route:maintenance')).toBe(false)
    expect(canAccessPath('employee', '/machines')).toBe(true)
    expect(canAccessPath('employee', '/locations')).toBe(false)
  })

  it('maps known paths to route permissions', () => {
    expect(permissionForPath('/machines/new')).toBe('route:machines-manage')
    expect(permissionForPath('/machines/abc')).toBe('route:machines')
  })

  it('defines permissions for every role', () => {
    for (const role of USER_ROLES) {
      expect(hasPermission(role, 'route:dashboard')).toBe(true)
      expect(hasPermission(role, 'route:profile')).toBe(true)
    }
  })
})