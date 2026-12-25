import { getAllowedScanOrigins } from '@/lib/app-url'
import {
  isValidMachineCode,
  normalizeMachineCodeInput,
} from '@/features/qr/lib/machine-code-pattern'

/**
 * Extracts a machine code from a scanned QR string.
 * Accepts only our scan URLs (allowed origins) or a plain machine code.
 */
export function parseMachineCodeFromQrPayload(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }

  if (isValidMachineCode(trimmed)) {
    return normalizeMachineCodeInput(trimmed)
  }

  const relative = trimmed.match(/^\/scan\/([^/?#]+)\/?$/)
  if (relative?.[1]) {
    const code = decodeURIComponent(relative[1])
    if (isValidMachineCode(code)) {
      return normalizeMachineCodeInput(code)
    }
  }

  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null
    }
    const allowed = getAllowedScanOrigins()
    if (!allowed.includes(url.origin)) {
      return null
    }
    const match = url.pathname.match(/^\/scan\/([^/]+)\/?$/)
    if (!match?.[1]) {
      return null
    }
    const code = decodeURIComponent(match[1])
    if (isValidMachineCode(code)) {
      return normalizeMachineCodeInput(code)
    }
  } catch {
    return null
  }

  return null
}