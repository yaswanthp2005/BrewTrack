export type CleaningDueStatus = 'up_to_date' | 'due_soon' | 'overdue'

export const CLEANING_STATUS_LABELS: Record<CleaningDueStatus, string> = {
  up_to_date: 'Up to date',
  due_soon: 'Due soon',
  overdue: 'Overdue',
}

const DUE_SOON_MS = 2 * 24 * 60 * 60 * 1000

export function cleaningDueStatus(nextDueAt: string | null): CleaningDueStatus {
  if (!nextDueAt) {
    return 'up_to_date'
  }
  const due = new Date(nextDueAt).getTime()
  if (Number.isNaN(due)) {
    return 'up_to_date'
  }
  const now = Date.now()
  if (due <= now) {
    return 'overdue'
  }
  if (due - now <= DUE_SOON_MS) {
    return 'due_soon'
  }
  return 'up_to_date'
}

/** Worst status across multiple due dates. */
export function aggregateCleaningStatus(
  dueDates: readonly (string | null)[],
): CleaningDueStatus {
  let worst: CleaningDueStatus = 'up_to_date'
  for (const d of dueDates) {
    const s = cleaningDueStatus(d)
    if (s === 'overdue') return 'overdue'
    if (s === 'due_soon') worst = 'due_soon'
  }
  return worst
}