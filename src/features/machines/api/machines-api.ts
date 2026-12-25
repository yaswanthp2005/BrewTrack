import {
  generateMachineCode,
  resolveMachineCode,
} from '@/features/machines/lib/machine-code'
import { upsertMachineModelForMachine } from '@/features/machines/api/machine-models-api'
import type { MachineFormValues } from '@/features/machines/lib/machine-schemas'
import type {
  MachineWithRelations,
  MachinesListFilters,
} from '@/features/machines/types'
import { MACHINES_PAGE_SIZE } from '@/features/machines/types'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Database } from '@/types/database'

const machineSelect = `
  *,
  machine_models!inner (
    id,
    brand,
    model_name,
    default_cleaning_interval_days
  ),
  locations!inner (
    id,
    name,
    city,
    state,
    is_active
  )
`

export type MachinesListResult = {
  machines: MachineWithRelations[]
  total: number
  hasMore: boolean
}

function escapeIlike(term: string): string {
  return term.replace(/[%_\\]/g, '\\$&')
}

export async function fetchMachinesPage(
  filters: MachinesListFilters,
  page: number,
): Promise<MachinesListResult> {
  const supabase = getSupabase()
  const from = page * MACHINES_PAGE_SIZE
  const to = from + MACHINES_PAGE_SIZE - 1

  let query = supabase
    .from('machines')
    .select(machineSelect, { count: 'exact' })
    .order('name', { ascending: true })
    .range(from, to)

  if (filters.locationId !== 'all') {
    query = query.eq('location_id', filters.locationId)
  }

  if (filters.status !== 'all') {
    query = query.eq('status', filters.status)
  }

  const search = filters.search.trim()
  if (search) {
    const pattern = `%${escapeIlike(search)}%`
    query = query.or(
      `machine_code.ilike.${pattern},name.ilike.${pattern},machine_models.brand.ilike.${pattern},machine_models.model_name.ilike.${pattern}`,
    )
  }

  const { data, error, count } = await query

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load machines.'))
  }

  const machines = (data ?? []) as MachineWithRelations[]
  const total = count ?? machines.length

  return {
    machines,
    total,
    hasMore: from + machines.length < total,
  }
}

export type ScanResolveResult =
  | { ok: true; machine: MachineWithRelations }
  | { ok: false; reason: 'not_found' | 'inactive' }

export async function fetchMachineByCode(
  machineCode: string,
): Promise<MachineWithRelations | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select(machineSelect)
    .eq('machine_code', machineCode.trim())
    .maybeSingle()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to look up this machine.'))
  }

  return (data as MachineWithRelations | null) ?? null
}

export async function resolveMachineFromScanCode(
  machineCode: string,
): Promise<ScanResolveResult> {
  const machine = await fetchMachineByCode(machineCode)
  if (!machine) {
    return { ok: false, reason: 'not_found' }
  }
  if (machine.status === 'inactive' || !machine.locations.is_active) {
    return { ok: false, reason: 'inactive' }
  }
  return { ok: true, machine }
}

export async function regenerateMachineCode(
  machineId: string,
): Promise<MachineWithRelations> {
  const newCode = await resolveMachineCode(generateMachineCode())
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .update({ machine_code: newCode })
    .eq('id', machineId)
    .select(machineSelect)
    .single()

  if (error) {
    throw new Error(
      toUserDbMessage(error, 'Unable to regenerate the machine code.'),
    )
  }

  return data as MachineWithRelations
}

export async function fetchMachineById(
  id: string,
): Promise<MachineWithRelations | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select(machineSelect)
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load this machine.'))
  }

  return (data as MachineWithRelations | null) ?? null
}

export async function fetchMachinesByLocation(
  locationId: string,
): Promise<MachineWithRelations[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select(machineSelect)
    .eq('location_id', locationId)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load machines for location.'))
  }

  return (data ?? []) as MachineWithRelations[]
}

function computeInitialNextCleaning(
  installationDate: string | undefined,
  intervalDays: number,
): string {
  const base = installationDate
    ? new Date(`${installationDate}T12:00:00`)
    : new Date()
  const next = new Date(base)
  next.setDate(next.getDate() + intervalDays)
  return next.toISOString()
}

export async function createMachine(
  values: MachineFormValues,
): Promise<MachineWithRelations> {
  const machineCode = await resolveMachineCode(
    values.machineCode || undefined,
  ).catch((error) => {
    if (error instanceof Error && error.name === 'MachineCodeUnavailable') {
      throw new Error('This machine code is already in use.')
    }
    throw error
  })

  const model = await upsertMachineModelForMachine({
    brand: values.brand,
    modelName: values.model,
    cleaningIntervalDays: values.cleaningIntervalDays,
  })

  const nextCleaningAt = computeInitialNextCleaning(
    values.installationDate || undefined,
    values.cleaningIntervalDays,
  )

  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .insert({
      machine_code: machineCode,
      name: values.name.trim(),
      model_id: model.id,
      location_id: values.locationId,
      serial_number: values.serialNumber?.trim() || null,
      installation_date: values.installationDate || null,
      status: values.status,
      notes: values.notes?.trim() || null,
      next_cleaning_at: nextCleaningAt,
    })
    .select(machineSelect)
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to save the machine.'))
  }

  return data as MachineWithRelations
}

export async function updateMachine(
  id: string,
  values: MachineFormValues,
): Promise<MachineWithRelations> {
  const machineCode = values.machineCode?.trim()
  if (machineCode) {
    const supabase = getSupabase()
    const { data: conflict } = await supabase
      .from('machines')
      .select('id')
      .eq('machine_code', machineCode)
      .neq('id', id)
      .maybeSingle()

    if (conflict) {
      throw new Error('This machine code is already in use.')
    }
  }

  const model = await upsertMachineModelForMachine({
    brand: values.brand,
    modelName: values.model,
    cleaningIntervalDays: values.cleaningIntervalDays,
  })

  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .update({
      ...(machineCode ? { machine_code: machineCode } : {}),
      name: values.name.trim(),
      model_id: model.id,
      location_id: values.locationId,
      serial_number: values.serialNumber?.trim() || null,
      installation_date: values.installationDate || null,
      status: values.status,
      notes: values.notes?.trim() || null,
    })
    .eq('id', id)
    .select(machineSelect)
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update the machine.'))
  }

  return data as MachineWithRelations
}

export async function recordCleaningLog(input: {
  machineId: string
  cleaningType: Database['public']['Enums']['cleaning_type']
  notes?: string
}): Promise<string> {
  const supabase = getSupabase()
  const { data, error } = await supabase.rpc('create_cleaning_log', {
    p_machine_id: input.machineId,
    p_cleaning_type: input.cleaningType,
    p_notes: input.notes?.trim() || undefined,
    p_checklist_items: [],
  })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to record cleaning.'))
  }

  return data
}

export async function reportMachineIssue(input: {
  machineId: string
  title: string
  description?: string
  priority: Database['public']['Enums']['task_priority']
}): Promise<void> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('You must be signed in to report an issue.')
  }

  const { error } = await supabase.from('issues').insert({
    machine_id: input.machineId,
    reported_by: user.id,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    priority: input.priority,
  })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to submit the issue.'))
  }
}

export type CleaningLogRow = Database['public']['Tables']['cleaning_logs']['Row'] & {
  profiles: { full_name: string | null; email: string } | null
}

export async function fetchMachineCleaningLogs(
  machineId: string,
  limit = 10,
): Promise<CleaningLogRow[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('cleaning_logs')
    .select('*, profiles(full_name, email)')
    .eq('machine_id', machineId)
    .order('cleaned_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load cleaning history.'))
  }

  return (data ?? []) as CleaningLogRow[]
}

export type MaintenanceRecordRow =
  Database['public']['Tables']['maintenance_records']['Row'] & {
    profiles: { full_name: string | null } | null
  }

export async function fetchMachineMaintenanceRecords(
  machineId: string,
  limit = 10,
): Promise<MaintenanceRecordRow[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('maintenance_records')
    .select('*, profiles(full_name)')
    .eq('machine_id', machineId)
    .order('serviced_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(
      toUserDbMessage(error, 'Unable to load maintenance history.'),
    )
  }

  return (data ?? []) as MaintenanceRecordRow[]
}

export type IssueRow = Database['public']['Tables']['issues']['Row'] & {
  profiles: { full_name: string | null } | null
}

export async function fetchMachineIssues(
  machineId: string,
  limit = 10,
): Promise<IssueRow[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('issues')
    .select('*')
    .eq('machine_id', machineId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load reported issues.'))
  }

  return (data ?? []) as IssueRow[]
}

export type DashboardMachineStats = {
  total: number
  operational: number
  cleaningDue: number
  needsAttention: number
}

export async function fetchMachineDashboardStats(): Promise<DashboardMachineStats> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select('status, next_cleaning_at')

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load dashboard stats.'))
  }

  const rows = data ?? []
  const now = Date.now()
  let operational = 0
  let cleaningDue = 0
  let needsAttention = 0

  for (const row of rows) {
    if (row.status === 'operational') {
      operational += 1
      if (row.next_cleaning_at && new Date(row.next_cleaning_at).getTime() <= now) {
        cleaningDue += 1
      }
    } else if (row.status === 'under_maintenance') {
      needsAttention += 1
    }
  }

  return {
    total: rows.length,
    operational,
    cleaningDue,
    needsAttention,
  }
}

export async function fetchRecentlyCleanedMachines(limit = 5) {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select(machineSelect)
    .not('last_cleaned_at', 'is', null)
    .order('last_cleaned_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load recent cleaning data.'))
  }

  return (data ?? []) as MachineWithRelations[]
}

export async function fetchUpcomingCleaningMachines(limit = 5) {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select(machineSelect)
    .eq('status', 'operational')
    .not('next_cleaning_at', 'is', null)
    .order('next_cleaning_at', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load upcoming cleaning.'))
  }

  return (data ?? []) as MachineWithRelations[]
}