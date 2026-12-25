import { fetchMachineCleaningLogs } from '@/features/machines/api/machines-api'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'

export type TimelineEntry = {
  id: string
  kind:
    | 'cleaning'
    | 'maintenance'
    | 'issue'
    | 'downtime_start'
    | 'downtime_end'
    | 'status_change'
  at: string
  title: string
  subtitle?: string
}

export async function fetchMachineTimeline(machineId: string): Promise<TimelineEntry[]> {
  const supabase = getSupabase()
  const entries: TimelineEntry[] = []

  const [cleaning, maintenance, issues, statusEvents, downtime] = await Promise.all([
    fetchMachineCleaningLogs(machineId, 30),
    supabase
      .from('maintenance_records')
      .select('id, service_type, serviced_at, description')
      .eq('machine_id', machineId)
      .order('serviced_at', { ascending: false })
      .limit(30),
    supabase
      .from('issues')
      .select('id, title, status, created_at')
      .eq('machine_id', machineId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('machine_status_events')
      .select('id, previous_status, new_status, note, created_at')
      .eq('machine_id', machineId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('machine_downtime_events')
      .select('id, reason, started_at, ended_at')
      .eq('machine_id', machineId)
      .order('started_at', { ascending: false })
      .limit(30),
  ])

  for (const log of cleaning) {
    entries.push({
      id: `cleaning-${log.id}`,
      kind: 'cleaning',
      at: log.cleaned_at,
      title: `${log.cleaning_type.replace('_', ' ')} cleaning`,
      subtitle: log.profiles?.full_name ?? undefined,
    })
  }

  if (maintenance.error) {
    throw new Error(toUserDbMessage(maintenance.error, 'Unable to load timeline.'))
  }
  for (const row of maintenance.data ?? []) {
    entries.push({
      id: `maint-${row.id}`,
      kind: 'maintenance',
      at: row.serviced_at,
      title: row.service_type,
      subtitle: row.description ?? undefined,
    })
  }

  if (!issues.error) {
    for (const row of issues.data ?? []) {
      entries.push({
        id: `issue-${row.id}`,
        kind: 'issue',
        at: row.created_at,
        title: row.title,
        subtitle: row.status.replace('_', ' '),
      })
    }
  }

  if (!statusEvents.error) {
    for (const row of statusEvents.data ?? []) {
      entries.push({
        id: `status-${row.id}`,
        kind: 'status_change',
        at: row.created_at,
        title: `Status: ${row.previous_status ?? '?'} → ${row.new_status}`,
        subtitle: row.note ?? undefined,
      })
    }
  }

  if (!downtime.error) {
    for (const row of downtime.data ?? []) {
      entries.push({
        id: `down-start-${row.id}`,
        kind: 'downtime_start',
        at: row.started_at,
        title: 'Downtime started',
        subtitle: row.reason,
      })
      if (row.ended_at) {
        entries.push({
          id: `down-end-${row.id}`,
          kind: 'downtime_end',
          at: row.ended_at,
          title: 'Downtime ended',
          subtitle: row.reason,
        })
      }
    }
  }

  entries.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  return entries
}

export async function fetchOpenDowntime(machineId: string) {
  const supabase = getSupabase()
  const { data } = await supabase
    .from('machine_downtime_events')
    .select('*')
    .eq('machine_id', machineId)
    .is('ended_at', null)
    .maybeSingle()
  return data
}

export function downtimeDurationMs(startedAt: string, endedAt: string | null): number | null {
  if (!endedAt) return null
  return new Date(endedAt).getTime() - new Date(startedAt).getTime()
}