import type { PostgrestError } from '@supabase/supabase-js'

/** User-safe message from a Supabase/PostgREST error. */
export function toUserDbMessage(
  error: PostgrestError | Error | null | undefined,
  fallback: string,
): string {
  if (!error) {
    return fallback
  }

  const pgError = error as PostgrestError
  const code = 'code' in pgError ? pgError.code : undefined
  const message = error.message?.toLowerCase() ?? ''

  if (code === '23505') {
    if (message.includes('machines_machine_code')) {
      return 'This machine code is already in use. Choose a different code or leave it blank to generate one.'
    }
    if (message.includes('machines_serial')) {
      return 'This serial number is already registered on another machine.'
    }
    if (message.includes('machine_models_brand_model')) {
      return 'This brand and model combination already exists.'
    }
    return 'A record with these details already exists.'
  }

  if (code === '42501' || message.includes('permission') || message.includes('policy')) {
    return 'You do not have permission to perform this action.'
  }

  if (message.includes('not found')) {
    return 'The requested record could not be found.'
  }

  return fallback
}