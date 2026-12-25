import type { Tables } from '@/types/database'

export type MachineRow = Tables<'machines'>
export type MachineModelRow = Tables<'machine_models'>
export type LocationRow = Tables<'locations'>

export type MachineWithRelations = MachineRow & {
  machine_models: Pick<
    MachineModelRow,
    'id' | 'brand' | 'model_name' | 'default_cleaning_interval_days'
  >
  locations: Pick<LocationRow, 'id' | 'name' | 'city' | 'state' | 'is_active'>
}

export type MachinesListFilters = {
  search: string
  locationId: string | 'all'
  status: DbMachineStatusFilter
}

export type DbMachineStatusFilter = 'all' | MachineRow['status']

export const MACHINES_PAGE_SIZE = 20