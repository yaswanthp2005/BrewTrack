import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Database, Tables } from '@/types/database'

export type AuditLogRow = Tables<'audit_logs'> & {
  actor: { full_name: string | null; email: string } | null
}

export type AuditAction = Database['public']['Enums']['audit_action']

export type AuditListFilters = {
  dateFrom: string | null
  dateTo: string | null
  action: AuditAction | 'all'
  search: string
  limit?: number
}

const AUDIT_SELECT = `
  *,
  actor:profiles!audit_logs_actor_id_fkey ( full_name, email )
`

export async function fetchAuditLogs(filters: AuditListFilters): Promise<AuditLogRow[]> {
  const supabase = getSupabase()
  const limit = filters.limit ?? 200

  let query = supabase
    .from('audit_logs')
    .select(AUDIT_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (filters.action !== 'all') {
    query = query.eq('action', filters.action)
  }
  if (filters.dateFrom) {
    query = query.gte('created_at', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('created_at', filters.dateTo)
  }
  const search = filters.search.trim()
  if (search) {
    const pattern = `%${search.replace(/[%_\\]/g, '\\$&')}%`
    query = query.ilike('summary', pattern)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load audit log.'))
  }

  return (data ?? []) as AuditLogRow[]
}