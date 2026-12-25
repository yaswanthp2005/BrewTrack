import type { CleaningLogsFilter } from '@/features/cleaning/lib/cleaning-schemas'
import { CLEANING_LOGS_PAGE_SIZE } from '@/features/cleaning/lib/cleaning-schemas'
import type { CleaningType } from '@/features/cleaning/lib/cleaning-types'
import type { CleaningIntervalPreset } from '@/features/cleaning/lib/interval-presets'
import type { Database } from '@/types/database'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'

export type CleaningChecklistItem = Tables<'cleaning_checklists'>

export type CleaningLogListRow = Tables<'cleaning_logs'> & {
  machines: {
    id: string
    name: string
    machine_code: string
    location_id: string
    locations: { id: string; name: string } | null
  }
  profiles: { full_name: string | null; email: string } | null
  cleaning_log_items: {
    is_completed: boolean
    cleaning_checklists: { task_name: string; is_required: boolean } | null
  }[]
  attachments: {
    id: string
    file_path: string
    file_name: string
    content_type: string | null
  }[]
}

export type MachineCleaningSchedule = {
  machine_id: string
  cleaning_type: CleaningType
  interval_days: number
  interval_preset?: string
  assigned_staff_id?: string | null
  reminder_days_before?: number
  last_cleaned_at: string | null
  next_due_at: string | null
}

export type ModelCleaningDefault = {
  machine_model_id: string
  cleaning_type: CleaningType
  interval_preset: string
  interval_days: number
  reminder_days_before: number
  is_enabled: boolean
}

const logListSelect = `
  *,
  machines!inner (
    id,
    name,
    machine_code,
    location_id,
    locations ( id, name )
  ),
  profiles:performed_by ( full_name, email ),
  cleaning_log_items (
    is_completed,
    cleaning_checklists ( task_name, is_required )
  ),
  attachments ( id, file_path, file_name, content_type )
`

export async function fetchCleaningChecklist(params: {
  machineModelId: string
  cleaningType: CleaningType
}): Promise<CleaningChecklistItem[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('cleaning_checklists')
    .select('*')
    .eq('cleaning_type', params.cleaningType)
    .or(`machine_model_id.is.null,machine_model_id.eq.${params.machineModelId}`)
    .order('display_order', { ascending: true })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load checklist.'))
  }

  return data ?? []
}

export async function fetchMachineCleaningSchedules(
  machineId: string,
): Promise<MachineCleaningSchedule[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machine_cleaning_schedules')
    .select('*')
    .eq('machine_id', machineId)

  if (error) {
    if (error.code === '42P01') {
      return []
    }
    throw new Error(toUserDbMessage(error, 'Unable to load cleaning schedule.'))
  }

  return (data ?? []) as MachineCleaningSchedule[]
}

export async function ensureMachineCleaningSchedules(machineId: string): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase.rpc('ensure_machine_cleaning_schedules', {
    p_machine_id: machineId,
  })
  if (error && error.code !== '42883') {
    throw new Error(toUserDbMessage(error, 'Unable to initialize cleaning schedules.'))
  }
}

export type CreateCleaningInput = {
  machineId: string
  cleaningType: CleaningType
  cleanedAt: string
  notes?: string
  checklistItems: { checklistItemId: string; isCompleted: boolean }[]
  photos?: File[]
}

export async function createCleaningLogWithAttachments(
  input: CreateCleaningInput,
): Promise<string> {
  const supabase = getSupabase()

  const checklistPayload = input.checklistItems.map((item) => ({
    checklist_item_id: item.checklistItemId,
    is_completed: item.isCompleted,
  }))

  const { data: logId, error } = await supabase.rpc('create_cleaning_log', {
    p_machine_id: input.machineId,
    p_cleaning_type: input.cleaningType,
    p_cleaned_at: input.cleanedAt,
    p_notes: input.notes?.trim() || undefined,
    p_checklist_items: checklistPayload,
  })

  if (error || !logId) {
    throw new Error(toUserDbMessage(error, 'Unable to save the cleaning log.'))
  }

  const rawPhotos = input.photos ?? []
  if (rawPhotos.length === 0) {
    return logId
  }

  const { compressImagesForUpload } = await import('@/lib/image-compress')
  const photos = await compressImagesForUpload(rawPhotos)

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('You must be signed in to upload photos.')
  }

  const uploadErrors: string[] = []
  for (const file of photos) {
    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(0, 80)
    const path = `${input.machineId}/${logId}/${crypto.randomUUID()}-${safeName}`

    const { error: uploadError } = await supabase.storage
      .from('cleaning-photos')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || undefined,
      })

    if (uploadError) {
      uploadErrors.push(file.name)
      continue
    }

    const { error: attachError } = await supabase.from('attachments').insert({
      machine_id: input.machineId,
      cleaning_log_id: logId,
      uploaded_by: user.id,
      file_path: path,
      file_name: file.name,
      content_type: file.type || null,
    })

    if (attachError) {
      uploadErrors.push(file.name)
      void supabase.storage.from('cleaning-photos').remove([path])
    }
  }

  if (uploadErrors.length > 0) {
    throw new Error(
      `Cleaning was saved, but some photos could not be uploaded: ${uploadErrors.join(', ')}`,
    )
  }

  return logId
}

export async function fetchCleaningLogsPage(
  filters: CleaningLogsFilter,
  page: number,
): Promise<{ logs: CleaningLogListRow[]; total: number; hasMore: boolean }> {
  const supabase = getSupabase()
  const from = page * CLEANING_LOGS_PAGE_SIZE
  const to = from + CLEANING_LOGS_PAGE_SIZE - 1

  let query = supabase
    .from('cleaning_logs')
    .select(logListSelect, { count: 'exact' })
    .order('cleaned_at', { ascending: false })
    .range(from, to)

  if (filters.machineId !== 'all') {
    query = query.eq('machine_id', filters.machineId)
  }
  if (filters.locationId !== 'all') {
    query = query.eq('machines.location_id', filters.locationId)
  }
  if (filters.cleaningType !== 'all') {
    query = query.eq('cleaning_type', filters.cleaningType)
  }
  if (filters.dateFrom) {
    query = query.gte('cleaned_at', `${filters.dateFrom}T00:00:00.000Z`)
  }
  if (filters.dateTo) {
    query = query.lte('cleaned_at', `${filters.dateTo}T23:59:59.999Z`)
  }

  const { data, error, count } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load cleaning history.'))
  }

  let logs = (data ?? []) as CleaningLogListRow[]
  const search = filters.search.trim().toLowerCase()
  if (search) {
    logs = logs.filter(
      (log) =>
        log.machines.name.toLowerCase().includes(search) ||
        log.machines.machine_code.toLowerCase().includes(search),
    )
  }

  const total = count ?? logs.length
  return {
    logs,
    total,
    hasMore: from + logs.length < total,
  }
}

export async function getCleaningPhotoSignedUrl(
  filePath: string,
  expiresInSeconds = 3600,
): Promise<string> {
  const supabase = getSupabase()
  const { data, error } = await supabase.storage
    .from('cleaning-photos')
    .createSignedUrl(filePath, expiresInSeconds)

  if (error || !data?.signedUrl) {
    throw new Error('Unable to load photo.')
  }

  return data.signedUrl
}

export type ChecklistAdminInput = {
  cleaningType: CleaningType
  taskName: string
  displayOrder: number
  isRequired: boolean
  machineModelId?: string | null
}

export async function upsertChecklistItemAdmin(
  id: string | null,
  input: ChecklistAdminInput,
): Promise<Tables<'cleaning_checklists'>> {
  const supabase = getSupabase()
  const row = {
    cleaning_type: input.cleaningType,
    task_name: input.taskName.trim(),
    display_order: input.displayOrder,
    is_required: input.isRequired,
    machine_model_id: input.machineModelId ?? null,
  }

  if (id) {
    const { data, error } = await supabase
      .from('cleaning_checklists')
      .update(row)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      throw new Error(toUserDbMessage(error, 'Unable to update checklist item.'))
    }
    return data
  }

  const { data, error } = await supabase
    .from('cleaning_checklists')
    .insert(row)
    .select()
    .single()
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to add checklist item.'))
  }
  return data
}

export async function deleteChecklistItemAdmin(id: string): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase.from('cleaning_checklists').delete().eq('id', id)
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to delete checklist item.'))
  }
}

export async function fetchModelCleaningDefaults(
  modelId: string,
): Promise<ModelCleaningDefault[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machine_model_cleaning_defaults')
    .select('*')
    .eq('machine_model_id', modelId)

  if (error) {
    if (error.code === '42P01') return []
    throw new Error(toUserDbMessage(error, 'Unable to load model defaults.'))
  }
  return (data ?? []) as ModelCleaningDefault[]
}

export async function saveModelCleaningDefault(input: {
  modelId: string
  cleaningType: CleaningType
  preset: CleaningIntervalPreset
  intervalDays?: number
  reminderDaysBefore: number
  isEnabled: boolean
}): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase.rpc('admin_save_model_cleaning_default', {
    p_model_id: input.modelId,
    p_cleaning_type: input.cleaningType,
    p_preset: input.preset as Database['public']['Enums']['cleaning_interval_preset'],
    p_interval_days: input.intervalDays,
    p_reminder_days_before: input.reminderDaysBefore,
    p_is_enabled: input.isEnabled,
  })
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to save model default.'))
  }
}

export async function saveMachineCleaningScheduleAdmin(input: {
  machineId: string
  cleaningType: CleaningType
  preset: CleaningIntervalPreset
  intervalDays?: number
  nextDueAt?: string | null
  assignedStaffId?: string | null
  reminderDaysBefore: number
}): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase.rpc('admin_save_machine_cleaning_schedule', {
    p_machine_id: input.machineId,
    p_cleaning_type: input.cleaningType,
    p_preset: input.preset as Database['public']['Enums']['cleaning_interval_preset'],
    p_interval_days: input.intervalDays,
    p_next_due_at: input.nextDueAt ?? undefined,
    p_assigned_staff_id: input.assignedStaffId ?? undefined,
    p_reminder_days_before: input.reminderDaysBefore,
  })
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to save machine schedule.'))
  }
}

export async function fetchCleaningStaffProfiles() {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .eq('role', 'cleaning_staff')
    .eq('is_active', true)
    .order('full_name')
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load cleaning staff.'))
  }
  return data ?? []
}

export async function fetchAllChecklistsAdmin(): Promise<CleaningChecklistItem[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('cleaning_checklists')
    .select('*')
    .order('cleaning_type')
    .order('display_order')

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load checklists.'))
  }

  return data ?? []
}