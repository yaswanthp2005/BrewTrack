const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatMachineDate(iso: string | null | undefined): string {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  if (iso.length <= 10) {
    return dateFormatter.format(date)
  }
  return dateTimeFormatter.format(date)
}

export function formatLocationLabel(
  name: string,
  parts: { city?: string | null; state?: string | null },
): string {
  const suffix = [parts.city, parts.state].filter(Boolean).join(', ')
  return suffix ? `${name} · ${suffix}` : name
}