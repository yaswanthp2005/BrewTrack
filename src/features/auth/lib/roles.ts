import type { Database } from '@/types/database'

export type UserRole = Database['public']['Enums']['user_role']

export const USER_ROLES = [
  'admin',
  'cleaning_staff',
  'technician',
  'employee',
] as const satisfies readonly UserRole[]

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  cleaning_staff: 'Cleaning staff',
  technician: 'Technician',
  employee: 'Employee',
}

export function formatRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role]
}