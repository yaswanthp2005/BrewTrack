import type { MaintenanceListFilters } from '@/features/maintenance/lib/maintenance-schemas'
import { MAINTENANCE_PAGE_SIZE } from '@/features/maintenance/lib/maintenance-schemas'
import type { MaintenanceTaskStatus, TaskPriority } from '@/features/maintenance/lib/maintenance-labels'
import type { MaintenanceTaskFormValues } from '@/features/maintenance/lib/maintenance-schemas'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'

const taskSelect = `
  *,
  machines!inner ( id, name, machine_code, location_id, locations ( id, name ) ),
  assignee:profiles!maintenance_tasks_assigned_to_fkey ( full_name, email )
`

export type MaintenanceTaskRow = Tables<'maintenance_tasks'> & {
  machines: {
    id: string
    name: string
    machine_code: string
    location_id: string
    locations: { id: string; name: string } | null
  }
  assignee: { full_name: string | null; email: string } | null
}

export async function fetchMaintenanceTasksPage(
  filters: MaintenanceListFilters,
  page: number,
) {
  const supabase = getSupabase()
  const from = page * MAINTENANCE_PAGE_SIZE
  const to = from + MAINTENANCE_PAGE_SIZE - 1

  let query = supabase
    .from('maintenance_tasks')
    .select(taskSelect, { count: 'exact' })
    .order('due_date', { ascending: true, nullsFirst: false })
    .range(from, to)

  if (filters.machineId !== 'all') query = query.eq('machine_id', filters.machineId)
  if (filters.assignedTo !== 'all') {
    query = query.eq('assigned_to', filters.assignedTo)
  }
  if (filters.status !== 'all') query = query.eq('status', filters.status)

  const { data, error, count } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load maintenance tasks.'))
  }

  let tasks = (data ?? []) as MaintenanceTaskRow[]
  const q = filters.search.trim().toLowerCase()
  if (q) {
    tasks = tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.machines.name.toLowerCase().includes(q),
    )
  }

  const total = count ?? tasks.length
  return { tasks, total, hasMore: from + tasks.length < total }
}

export async function createMaintenanceTask(
  values: MaintenanceTaskFormValues,
): Promise<MaintenanceTaskRow> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('maintenance_tasks')
    .insert({
      machine_id: values.machineId,
      title: values.title.trim(),
      description: values.description?.trim() || null,
      assigned_to: values.assignedTo || null,
      due_date: values.dueDate || null,
      priority: values.priority,
      status: values.status ?? 'pending',
    })
    .select(taskSelect)
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to create maintenance task.'))
  }

  return data as MaintenanceTaskRow
}

export async function updateMaintenanceTask(
  id: string,
  patch: {
    status?: MaintenanceTaskStatus
    assignedTo?: string | null
    priority?: TaskPriority
    dueDate?: string | null
  },
): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('maintenance_tasks')
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.assignedTo !== undefined ? { assigned_to: patch.assignedTo } : {}),
      ...(patch.priority ? { priority: patch.priority } : {}),
      ...(patch.dueDate !== undefined ? { due_date: patch.dueDate } : {}),
    })
    .eq('id', id)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update task.'))
  }
}

export async function completeMaintenanceTask(input: {
  taskId: string
  machineId: string
  serviceType: string
  description?: string
  partsReplaced?: string
  serviceProvider?: string
  cost?: number
  servicedAt: string
  photos?: File[]
}): Promise<string> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('You must be signed in.')

  const { data: record, error } = await supabase
    .from('maintenance_records')
    .insert({
      machine_id: input.machineId,
      maintenance_task_id: input.taskId,
      performed_by: user.id,
      service_type: input.serviceType.trim(),
      description: input.description?.trim() || null,
      parts_replaced: input.partsReplaced?.trim() || null,
      service_provider: input.serviceProvider?.trim() || null,
      cost: input.cost ?? null,
      serviced_at: input.servicedAt,
    })
    .select('id')
    .single()

  if (error || !record) {
    throw new Error(toUserDbMessage(error, 'Unable to save maintenance record.'))
  }

  await supabase
    .from('maintenance_tasks')
    .update({ status: 'completed' })
    .eq('id', input.taskId)

  await uploadMaintenancePhotos(
    input.machineId,
    record.id,
    user.id,
    input.photos ?? [],
  )

  return record.id
}

async function uploadMaintenancePhotos(
  machineId: string,
  recordId: string,
  userId: string,
  photos: File[],
) {
  if (photos.length === 0) return
  const supabase = getSupabase()
  const failed: string[] = []
  const { compressImagesForUpload } = await import('@/lib/image-compress')
  const compressed = await compressImagesForUpload(photos)

  for (const file of compressed) {
    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(0, 80)
    const path = `${machineId}/${recordId}/${crypto.randomUUID()}-${safeName}`
    const { error: up } = await supabase.storage
      .from('maintenance-photos')
      .upload(path, file, { contentType: file.type || undefined })
    if (up) {
      failed.push(file.name)
      continue
    }
    const { error: row } = await supabase.from('attachments').insert({
      machine_id: machineId,
      maintenance_record_id: recordId,
      uploaded_by: userId,
      file_path: path,
      file_name: file.name,
      content_type: file.type || null,
    })
    if (row) {
      failed.push(file.name)
      await supabase.storage.from('maintenance-photos').remove([path])
    }
  }

  if (failed.length > 0) {
    throw new Error(
      `Maintenance saved, but some photos failed: ${failed.join(', ')}`,
    )
  }
}

export async function getMaintenancePhotoSignedUrl(filePath: string) {
  const supabase = getSupabase()
  const { data, error } = await supabase.storage
    .from('maintenance-photos')
    .createSignedUrl(filePath, 3600)
  if (error || !data?.signedUrl) throw new Error('Unable to load photo.')
  return data.signedUrl
}