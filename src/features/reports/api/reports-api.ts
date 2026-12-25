import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Database } from '@/types/database'

export type ReportFilters = {
  dateFrom: string | null
  dateTo: string | null
  locationId: string | 'all'
  machineId: string | 'all'
  status: string | 'all'
}

type MachineStatus = Database['public']['Enums']['machine_status']
type IssueStatus = Database['public']['Enums']['issue_status']

export type MachineInventoryRow = {
  machine_code: string
  name: string
  status: MachineStatus
  location_name: string | null
  model_label: string | null
  serial_number: string | null
  installation_date: string | null
  last_cleaned_at: string | null
  next_cleaning_at: string | null
}

export async function fetchMachineInventoryReport(
  filters: ReportFilters,
): Promise<MachineInventoryRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('machines')
    .select(
      `
      machine_code,
      name,
      status,
      serial_number,
      installation_date,
      last_cleaned_at,
      next_cleaning_at,
      location:locations ( name ),
      model:machine_models ( brand, model_name )
    `,
    )
    .order('machine_code')

  if (filters.locationId !== 'all') {
    query = query.eq('location_id', filters.locationId)
  }
  if (filters.machineId !== 'all') {
    query = query.eq('id', filters.machineId)
  }
  if (filters.status !== 'all') {
    query = query.eq('status', filters.status as MachineStatus)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to generate inventory report.'))
  }

  return (data ?? []).map((row) => {
    const loc = row.location as { name: string } | null
    const model = row.model as { brand: string; model_name: string } | null
    return {
      machine_code: row.machine_code,
      name: row.name,
      status: row.status,
      location_name: loc?.name ?? null,
      model_label: model ? `${model.brand} ${model.model_name}` : null,
      serial_number: row.serial_number,
      installation_date: row.installation_date,
      last_cleaned_at: row.last_cleaned_at,
      next_cleaning_at: row.next_cleaning_at,
    }
  })
}

export type CleaningHistoryRow = {
  cleaned_at: string
  cleaning_type: string
  machine_name: string
  machine_code: string
  location_name: string | null
  performer: string | null
  notes: string | null
}

export async function fetchCleaningHistoryReport(
  filters: ReportFilters,
): Promise<CleaningHistoryRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('cleaning_logs')
    .select(
      `
      cleaned_at,
      cleaning_type,
      notes,
      performer:profiles!cleaning_logs_performed_by_fkey ( full_name, email ),
      machine:machines!inner (
        name,
        machine_code,
        location_id,
        location:locations ( name )
      )
    `,
    )
    .order('cleaned_at', { ascending: false })
    .limit(5000)

  if (filters.dateFrom) {
    query = query.gte('cleaned_at', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('cleaned_at', filters.dateTo)
  }
  if (filters.machineId !== 'all') {
    query = query.eq('machine_id', filters.machineId)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to generate cleaning report.'))
  }

  return (data ?? [])
    .map((row) => {
      const machine = row.machine as {
        name: string
        machine_code: string
        location_id: string
        location: { name: string } | null
      }
      const performer = row.performer as { full_name: string | null; email: string } | null
      return {
        cleaned_at: row.cleaned_at,
        cleaning_type: row.cleaning_type,
        machine_name: machine.name,
        machine_code: machine.machine_code,
        location_name: machine.location?.name ?? null,
        performer: performer?.full_name?.trim() || performer?.email || null,
        notes: row.notes,
        location_id: machine.location_id,
      }
    })
    .filter((row) => {
      if (filters.locationId === 'all') {
        return true
      }
      return row.location_id === filters.locationId
    })
    .map(({ cleaned_at, cleaning_type, machine_name, machine_code, location_name, performer, notes }) => ({
      cleaned_at,
      cleaning_type,
      machine_name,
      machine_code,
      location_name,
      performer,
      notes,
    }))
}

export type MaintenanceReportRow = {
  serviced_at: string
  service_type: string
  machine_name: string
  machine_code: string
  performer: string | null
  description: string | null
  cost: number | null
}

export async function fetchMaintenanceReport(
  filters: ReportFilters,
): Promise<MaintenanceReportRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('maintenance_records')
    .select(
      `
      serviced_at,
      service_type,
      description,
      cost,
      performer:profiles!maintenance_records_performed_by_fkey ( full_name, email ),
      machine:machines!inner ( name, machine_code, location_id )
    `,
    )
    .order('serviced_at', { ascending: false })
    .limit(5000)

  if (filters.dateFrom) {
    query = query.gte('serviced_at', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('serviced_at', filters.dateTo)
  }
  if (filters.machineId !== 'all') {
    query = query.eq('machine_id', filters.machineId)
  }
  if (filters.locationId !== 'all') {
    query = query.eq('machine.location_id', filters.locationId)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to generate maintenance report.'))
  }

  return (data ?? []).map((row) => {
    const machine = row.machine as { name: string; machine_code: string }
    const performer = row.performer as { full_name: string | null; email: string } | null
    return {
      serviced_at: row.serviced_at,
      service_type: row.service_type,
      machine_name: machine.name,
      machine_code: machine.machine_code,
      performer: performer?.full_name?.trim() || performer?.email || null,
      description: row.description,
      cost: row.cost,
    }
  })
}

export type IssueReportRow = {
  created_at: string
  title: string
  status: IssueStatus
  priority: string
  machine_name: string
  machine_code: string
  location_name: string | null
  reporter: string | null
  assignee: string | null
  resolved_at: string | null
}

export async function fetchIssuesReport(filters: ReportFilters): Promise<IssueReportRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('issues')
    .select(
      `
      created_at,
      title,
      status,
      priority,
      resolved_at,
      reporter:profiles!issues_reported_by_fkey ( full_name, email ),
      assignee:profiles!issues_assigned_to_fkey ( full_name, email ),
      machine:machines!inner (
        name,
        machine_code,
        location:locations ( name ),
        location_id
      )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(5000)

  if (filters.dateFrom) {
    query = query.gte('created_at', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('created_at', filters.dateTo)
  }
  if (filters.machineId !== 'all') {
    query = query.eq('machine_id', filters.machineId)
  }
  if (filters.status !== 'all') {
    query = query.eq('status', filters.status as IssueStatus)
  }
  if (filters.locationId !== 'all') {
    query = query.eq('machine.location_id', filters.locationId)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to generate issues report.'))
  }

  return (data ?? []).map((row) => {
    const machine = row.machine as {
      name: string
      machine_code: string
      location: { name: string } | null
    }
    const reporter = row.reporter as { full_name: string | null; email: string } | null
    const assignee = row.assignee as { full_name: string | null; email: string } | null
    return {
      created_at: row.created_at,
      title: row.title,
      status: row.status,
      priority: row.priority,
      machine_name: machine.name,
      machine_code: machine.machine_code,
      location_name: machine.location?.name ?? null,
      reporter: reporter?.full_name?.trim() || reporter?.email || null,
      assignee: assignee?.full_name?.trim() || assignee?.email || null,
      resolved_at: row.resolved_at,
    }
  })
}

export type LocationSummaryRow = {
  location_name: string
  machine_count: number
  operational: number
  under_maintenance: number
  inactive: number
  open_issues: number
}

export async function fetchLocationSummaryReport(
  filters: ReportFilters,
): Promise<LocationSummaryRow[]> {
  const supabase = getSupabase()
  const { data: locations, error: locError } = await supabase
    .from('locations')
    .select('id, name')
    .eq('is_active', true)
    .order('name')

  if (locError) {
    throw new Error(toUserDbMessage(locError, 'Unable to load locations.'))
  }

  const { data: machines, error: machError } = await supabase
    .from('machines')
    .select('id, location_id, status')

  if (machError) {
    throw new Error(toUserDbMessage(machError, 'Unable to load machines.'))
  }

  const { data: openIssues, error: issueError } = await supabase
    .from('issues')
    .select('machine_id, status')
    .not('status', 'in', '("resolved","closed")')
  if (issueError) {
    throw new Error(toUserDbMessage(issueError, 'Unable to load issues.'))
  }

  const machineById = new Map((machines ?? []).map((m) => [m.id, m]))
  const openByLocation = new Map<string, number>()
  for (const issue of openIssues ?? []) {
    const machine = machineById.get(issue.machine_id)
    if (!machine) continue
    openByLocation.set(machine.location_id, (openByLocation.get(machine.location_id) ?? 0) + 1)
  }

  const rows: LocationSummaryRow[] = []
  for (const loc of locations ?? []) {
    if (filters.locationId !== 'all' && loc.id !== filters.locationId) {
      continue
    }
    const atLoc = (machines ?? []).filter((m) => m.location_id === loc.id)
    rows.push({
      location_name: loc.name,
      machine_count: atLoc.length,
      operational: atLoc.filter((m) => m.status === 'operational').length,
      under_maintenance: atLoc.filter((m) => m.status === 'under_maintenance').length,
      inactive: atLoc.filter((m) => m.status === 'inactive').length,
      open_issues: openByLocation.get(loc.id) ?? 0,
    })
  }

  return rows
}

export type DowntimeReportRow = {
  machine_name: string
  machine_code: string
  reason: string | null
  started_at: string
  ended_at: string | null
  duration_hours: number | null
}

export async function fetchDowntimeReport(
  filters: ReportFilters,
): Promise<DowntimeReportRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('machine_downtime_events')
    .select(
      `
      reason,
      started_at,
      ended_at,
      machine:machines!inner ( name, machine_code, location_id )
    `,
    )
    .order('started_at', { ascending: false })
    .limit(5000)

  if (filters.dateFrom) {
    query = query.gte('started_at', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('started_at', filters.dateTo)
  }
  if (filters.machineId !== 'all') {
    query = query.eq('machine_id', filters.machineId)
  }
  if (filters.locationId !== 'all') {
    query = query.eq('machine.location_id', filters.locationId)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to generate downtime report.'))
  }

  return (data ?? []).map((row) => {
    const machine = row.machine as { name: string; machine_code: string }
    const start = new Date(row.started_at).getTime()
    const end = row.ended_at ? new Date(row.ended_at).getTime() : null
    const durationHours =
      end !== null ? Math.round(((end - start) / 3_600_000) * 10) / 10 : null
    return {
      machine_name: machine.name,
      machine_code: machine.machine_code,
      reason: row.reason,
      started_at: row.started_at,
      ended_at: row.ended_at,
      duration_hours: durationHours,
    }
  })
}