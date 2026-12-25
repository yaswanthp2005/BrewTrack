import type { IssuesListFilters } from '@/features/issues/lib/issue-schemas'
import { ISSUES_PAGE_SIZE } from '@/features/issues/lib/issue-schemas'
import type { IssuePriority, IssueStatus } from '@/features/issues/lib/issue-labels'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'

const issueListSelect = `
  *,
  machines!inner (
    id,
    name,
    machine_code,
    location_id,
    locations ( id, name )
  ),
  reporter:profiles!issues_reported_by_fkey ( full_name, email ),
  assignee:profiles!issues_assigned_to_fkey ( full_name, email )
`

export type IssueListRow = Tables<'issues'> & {
  machines: {
    id: string
    name: string
    machine_code: string
    location_id: string
    locations: { id: string; name: string } | null
  }
  reporter: { full_name: string | null; email: string } | null
  assignee: { full_name: string | null; email: string } | null
}

export type IssueDetail = IssueListRow & {
  attachments: Tables<'attachments'>[]
  issue_activities: {
    id: string
    activity_type: string
    message: string | null
    metadata: unknown
    created_at: string
    actor_id: string | null
    profiles: { full_name: string | null } | null
  }[]
}

export async function fetchTechnicianProfiles() {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role')
    .in('role', ['technician', 'admin'])
    .eq('is_active', true)
    .order('full_name')

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load technicians.'))
  }

  return data ?? []
}

export async function createIssueWithAttachments(input: {
  machineId: string
  title: string
  description?: string
  priority: IssuePriority
  reportedAt: string
  photos?: File[]
}): Promise<string> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('You must be signed in to report an issue.')
  }

  const { data: issue, error } = await supabase
    .from('issues')
    .insert({
      machine_id: input.machineId,
      reported_by: user.id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      priority: input.priority,
      status: 'open',
      reported_at: input.reportedAt,
    })
    .select('id')
    .single()

  if (error || !issue) {
    throw new Error(toUserDbMessage(error, 'Unable to submit the issue.'))
  }

  await uploadIssuePhotos(input.machineId, issue.id, user.id, input.photos ?? [])
  return issue.id
}

async function uploadIssuePhotos(
  machineId: string,
  issueId: string,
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
    const path = `${machineId}/${issueId}/${crypto.randomUUID()}-${safeName}`
    const { error: up } = await supabase.storage.from('issue-photos').upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
    })
    if (up) {
      failed.push(file.name)
      continue
    }
    const { error: row } = await supabase.from('attachments').insert({
      machine_id: machineId,
      issue_id: issueId,
      uploaded_by: userId,
      file_path: path,
      file_name: file.name,
      content_type: file.type || null,
    })
    if (row) {
      failed.push(file.name)
      await supabase.storage.from('issue-photos').remove([path])
    }
  }

  if (failed.length > 0) {
    throw new Error(
      `Issue saved, but some photos failed to upload: ${failed.join(', ')}`,
    )
  }
}

export async function fetchIssuesPage(filters: IssuesListFilters, page: number) {
  const supabase = getSupabase()
  const from = page * ISSUES_PAGE_SIZE
  const to = from + ISSUES_PAGE_SIZE - 1

  let query = supabase
    .from('issues')
    .select(issueListSelect, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  if (filters.machineId !== 'all') query = query.eq('machine_id', filters.machineId)
  if (filters.locationId !== 'all') {
    query = query.eq('machines.location_id', filters.locationId)
  }
  if (filters.priority !== 'all') query = query.eq('priority', filters.priority)
  if (filters.status !== 'all') query = query.eq('status', filters.status)

  const { data, error, count } = await query
  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load issues.'))
  }

  let issues = (data ?? []) as IssueListRow[]
  const q = filters.search.trim().toLowerCase()
  if (q) {
    issues = issues.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.machines.name.toLowerCase().includes(q) ||
        i.machines.machine_code.toLowerCase().includes(q),
    )
  }

  const total = count ?? issues.length
  return { issues, total, hasMore: from + issues.length < total }
}

export async function fetchIssueById(id: string): Promise<IssueDetail | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('issues')
    .select(
      `${issueListSelect}, attachments (*), issue_activities ( id, activity_type, message, metadata, created_at, actor_id, profiles:actor_id ( full_name ) )`,
    )
    .eq('id', id)
    .order('created_at', { ascending: false, foreignTable: 'issue_activities' })
    .maybeSingle()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load this issue.'))
  }

  return (data as IssueDetail | null) ?? null
}

export async function updateIssue(
  id: string,
  patch: {
    status?: IssueStatus
    assignedTo?: string | null
    priority?: IssuePriority
  },
): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('issues')
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.assignedTo !== undefined ? { assigned_to: patch.assignedTo } : {}),
      ...(patch.priority ? { priority: patch.priority } : {}),
    })
    .eq('id', id)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update the issue.'))
  }
}

export async function getIssuePhotoSignedUrl(filePath: string) {
  const supabase = getSupabase()
  const { data, error } = await supabase.storage
    .from('issue-photos')
    .createSignedUrl(filePath, 3600)
  if (error || !data?.signedUrl) {
    throw new Error('Unable to load photo.')
  }
  return data.signedUrl
}

export async function setMachineOperationalStatus(input: {
  machineId: string
  status: 'operational' | 'under_maintenance' | 'inactive'
  note?: string
  issueId?: string
  maintenanceTaskId?: string
}) {
  const supabase = getSupabase()
  const { error } = await supabase.rpc('set_machine_operational_status', {
    p_machine_id: input.machineId,
    p_status: input.status,
    p_note: input.note ?? undefined,
    p_issue_id: input.issueId ?? undefined,
    p_maintenance_task_id: input.maintenanceTaskId ?? undefined,
  })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update machine status.'))
  }
}