/** Public site origin for QR links (`https://your-domain.com`). */
export function getPublicAppOrigin(): string {
  const configured = import.meta.env.VITE_APP_PUBLIC_URL?.trim()
  if (configured) {
    return configured.replace(/\/$/, '')
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return 'https://your-domain.com'
}

export function getAllowedScanOrigins(): string[] {
  const origins = new Set<string>()
  origins.add(getPublicAppOrigin())
  if (typeof window !== 'undefined' && window.location?.origin) {
    origins.add(window.location.origin)
  }
  return [...origins]
}

export function buildMachineScanUrl(machineCode: string): string {
  const code = encodeURIComponent(machineCode.trim())
  return `${getPublicAppOrigin()}/scan/${code}`
}