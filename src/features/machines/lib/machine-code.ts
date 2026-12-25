import { getSupabase } from '@/lib/supabase'

const CODE_PREFIX = 'BT'

/** Generates a human-readable code; uniqueness is verified separately. */
export function generateMachineCode(): string {
  const token = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
  return `${CODE_PREFIX}-${token}`
}

export async function isMachineCodeAvailable(code: string): Promise<boolean> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machines')
    .select('id')
    .eq('machine_code', code.trim())
    .maybeSingle()

  if (error) {
    throw error
  }

  return !data
}

export async function resolveMachineCode(
  proposed: string | undefined,
): Promise<string> {
  const trimmed = proposed?.trim()
  if (trimmed) {
    const available = await isMachineCodeAvailable(trimmed)
    if (!available) {
      const conflict = new Error('machine_code_unavailable')
      conflict.name = 'MachineCodeUnavailable'
      throw conflict
    }
    return trimmed
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateMachineCode()
    if (await isMachineCodeAvailable(candidate)) {
      return candidate
    }
  }

  throw new Error('Unable to generate a unique machine code. Try again.')
}