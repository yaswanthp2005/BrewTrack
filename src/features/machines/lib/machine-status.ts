import type { MachineStatus } from '@/components/common/status-badge'
import type { Database } from '@/types/database'

export type DbMachineStatus = Database['public']['Enums']['machine_status']

export const DB_MACHINE_STATUS_VALUES = [
  'operational',
  'under_maintenance',
  'inactive',
] as const satisfies readonly DbMachineStatus[]

export const DB_MACHINE_STATUSES: DbMachineStatus[] = [
  ...DB_MACHINE_STATUS_VALUES,
]

export const DB_STATUS_LABELS: Record<DbMachineStatus, string> = {
  operational: 'Operational',
  under_maintenance: 'Under maintenance',
  inactive: 'Inactive',
}

/** Badge status from DB row + cleaning schedule. */
export function deriveMachineBadgeStatus(
  status: DbMachineStatus,
  nextCleaningAt: string | null,
): MachineStatus {
  if (status === 'under_maintenance') {
    return 'maintenance'
  }
  if (status === 'inactive') {
    return 'offline'
  }
  if (nextCleaningAt) {
    const due = new Date(nextCleaningAt)
    if (!Number.isNaN(due.getTime()) && due.getTime() <= Date.now()) {
      return 'cleaning_due'
    }
  }
  return 'operational'
}